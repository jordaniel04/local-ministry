-- "Dar de baja": la persona conserva su historial pero deja de verse en toda la app.
-- Solo aparece en la lista de dados de baja (Administración) y desde ahí se reactiva.
alter table public.people
  add column excluded_on date,
  add column exclusion_reason text,
  add constraint people_exclusion_complete check (
    (excluded_on is null and exclusion_reason is null)
    or (excluded_on is not null and length(btrim(exclusion_reason)) > 0)
  );

-- Ayudantes security definer: las políticas no pueden mirar a una persona ya oculta.
create function public.is_person_excluded(p_person_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.people where id = p_person_id and excluded_on is not null) $$;

create function public.is_enrollment_excluded(p_enrollment_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from public.formation_enrollments e join public.people p on p.id = e.person_id
  where e.id = p_enrollment_id and p.excluded_on is not null) $$;

create function public.is_module_enrollment_excluded(p_module_enrollment_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (
  select 1 from public.formation_module_enrollments m
  join public.formation_enrollments e on e.id = m.enrollment_id
  join public.people p on p.id = e.person_id
  where m.id = p_module_enrollment_id and p.excluded_on is not null) $$;

revoke execute on function public.is_person_excluded(uuid), public.is_enrollment_excluded(uuid), public.is_module_enrollment_excluded(uuid) from public, anon;
grant execute on function public.is_person_excluded(uuid), public.is_enrollment_excluded(uuid), public.is_module_enrollment_excluded(uuid) to authenticated;

-- people: quien está dado de baja no se lee ni se edita; la baja y la reactivación van por las funciones de abajo.
drop policy authenticated_all on public.people;
drop policy authenticated_read on public.people;
create policy people_read on public.people for select using (auth.role() = 'authenticated' and excluded_on is null);
create policy people_insert on public.people for insert with check (auth.role() = 'authenticated' and excluded_on is null);
create policy people_update on public.people for update using (auth.role() = 'authenticated' and excluded_on is null) with check (auth.role() = 'authenticated' and excluded_on is null);
create policy people_delete on public.people for delete using (auth.role() = 'authenticated' and excluded_on is null);

-- Todo lo que la persona hizo deja de verse (restrictivas: se suman a las políticas actuales).
create policy hide_excluded on public.attendance as restrictive for select using (not public.is_person_excluded(person_id));
create policy hide_excluded on public.person_lesson_progress as restrictive for select using (not public.is_person_excluded(person_id));
create policy hide_excluded on public.leader_ministries as restrictive for select using (not public.is_person_excluded(person_id));
create policy hide_excluded on public.leader_sessions as restrictive for select using (not public.is_person_excluded(leader_id));
create policy hide_excluded on public.tasks as restrictive for select using (not public.is_person_excluded(assigned_to) and not public.is_person_excluded(related_person_id));
create policy hide_excluded on public.formation_enrollments as restrictive for select using (not public.is_person_excluded(person_id));
create policy hide_excluded on public.formation_module_enrollments as restrictive for select using (not public.is_enrollment_excluded(enrollment_id));
create policy hide_excluded on public.formation_module_progress as restrictive for select using (not public.is_enrollment_excluded(enrollment_id));
create policy hide_excluded on public.formation_assessment_scores as restrictive for select using (not public.is_module_enrollment_excluded(module_enrollment_id));
create policy hide_excluded on public.formation_exposition_members as restrictive for select using (not public.is_module_enrollment_excluded(module_enrollment_id));
create policy hide_excluded on public.formation_exposition_scores as restrictive for select using (not public.is_module_enrollment_excluded(module_enrollment_id));
create policy hide_excluded on public.formation_module_cycle_members as restrictive for select using (not public.is_module_enrollment_excluded(module_enrollment_id));

-- La vista previa de asistencia debe dar lo mismo con o sin RLS (guardar corre como definer).
create or replace function public.preview_module_attendance_grade(
  p_study_cycle_id uuid, p_module_id uuid,
  p_starts_on date, p_ends_on date, p_sessions jsonb
) returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  v_session_count integer;
  v_scale numeric;
  v_weight numeric;
  v_result jsonb;
begin
  if not exists (
    select 1 from public.formation_study_cycle_modules
    where study_cycle_id = p_study_cycle_id and module_id = p_module_id
  ) then
    raise exception 'El manual no pertenece al ciclo seleccionado.';
  end if;

  if p_starts_on is null or p_ends_on is null or p_ends_on < p_starts_on then
    raise exception 'Revisa las fechas del período.';
  end if;

  if jsonb_typeof(p_sessions) is distinct from 'object' or p_sessions = '{}'::jsonb then
    raise exception 'Selecciona al menos un culto.';
  end if;

  -- Validate the keys before casting so a malformed id gets the friendly message.
  if exists (
    select 1 from jsonb_object_keys(p_sessions) as entry(id)
    where entry.id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) then
    raise exception 'Revisa los cultos seleccionados y sus fechas.';
  end if;

  if exists (
    select 1
    from jsonb_each_text(p_sessions) as chosen(id, reason)
    left join public.class_sessions s on s.id = chosen.id::uuid
    where reason is null or reason not in ('teaching', 'required')
      or s.id is null or s.session_date not between p_starts_on and p_ends_on
  ) then
    raise exception 'Revisa los cultos seleccionados y sus fechas.';
  end if;

  select p.scale_max, c.weight into v_scale, v_weight
  from public.formation_assessment_plans p
  join public.formation_assessment_components c on c.plan_id = p.id
  where p.module_id = p_module_id and p.is_active
    and c.component_key = 'attendance' and c.is_active;

  if not found then
    raise exception 'El manual necesita un componente activo de asistencia en el plan de notas.';
  end if;

  select count(distinct id::uuid) into v_session_count from jsonb_object_keys(p_sessions) as chosen(id);

  with chosen as (
    select distinct id::uuid as id from jsonb_object_keys(p_sessions) as entry(id)
  ), counts as (
    select e.id as enrollment_id,
      count(*) filter (where a.status in ('present', 'late', 'justified')) as credited,
      count(*) filter (where a.status in ('present', 'late', 'justified', 'absent')) as recorded
    from public.formation_module_enrollments e
    join public.formation_enrollments f on f.id = e.enrollment_id
    cross join chosen
    left join public.attendance a on a.session_id = chosen.id and a.person_id = f.person_id
    where e.module_id = p_module_id and e.study_cycle_id = p_study_cycle_id
      and e.status = 'in_progress' and e.enrollment_type <> 'historical'
      and not public.is_person_excluded(f.person_id)
    group by e.id
  )
  select jsonb_build_object(
    'scale', v_scale, 'weight', v_weight, 'session_count', v_session_count,
    'rows', coalesce(jsonb_agg(jsonb_build_object(
      'enrollment_id', enrollment_id, 'credited', credited, 'missing', v_session_count - recorded,
      'grade', case when recorded = v_session_count then round(v_scale * credited / v_session_count, 2) end,
      'contribution', case when recorded = v_session_count then round(v_scale * v_weight * credited / (100 * v_session_count), 2) end
    ) order by enrollment_id), '[]'::jsonb)
  ) into v_result from counts;
  return v_result;
end;
$$;

create function public.list_excluded_people()
returns table (id uuid, first_name text, last_name text, excluded_on date, exclusion_reason text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.first_name, p.last_name, p.excluded_on, p.exclusion_reason
  from public.people p where p.excluded_on is not null
  order by p.excluded_on desc, p.last_name, p.first_name
$$;

create function public.exclude_person(p_person_id uuid, p_excluded_on date, p_reason text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.has_module_write_permission('people') then
    raise exception 'No tienes permiso para dar de baja personas.' using errcode = '42501';
  end if;
  if p_excluded_on is null or p_excluded_on > current_date then
    raise exception 'La fecha de baja no puede ser futura.';
  end if;
  if p_reason is null or length(btrim(p_reason)) = 0 then
    raise exception 'Escribe el motivo de la baja.';
  end if;
  update public.people
    set excluded_on = p_excluded_on, exclusion_reason = btrim(p_reason), updated_at = now()
    where id = p_person_id and excluded_on is null;
  if not found then
    raise exception 'La persona no existe o ya está dada de baja.';
  end if;
end;
$$;

create function public.reinstate_person(p_person_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_first text; v_last text;
begin
  if not public.has_module_write_permission('people') then
    raise exception 'No tienes permiso para reactivar personas.' using errcode = '42501';
  end if;
  select first_name, last_name into v_first, v_last from public.people where id = p_person_id and excluded_on is not null;
  if not found then
    raise exception 'La persona no está dada de baja.';
  end if;
  if exists (
    select 1 from public.people
    where excluded_on is null and lower(btrim(first_name)) = lower(btrim(v_first)) and lower(btrim(last_name)) = lower(btrim(v_last))
  ) then
    raise exception 'Ya existe otra persona activa con ese nombre.';
  end if;
  update public.people set excluded_on = null, exclusion_reason = null, updated_at = now() where id = p_person_id;
end;
$$;

revoke execute on function public.list_excluded_people(), public.exclude_person(uuid, date, text), public.reinstate_person(uuid) from public, anon;
grant execute on function public.list_excluded_people(), public.exclude_person(uuid, date, text), public.reinstate_person(uuid) to authenticated;
