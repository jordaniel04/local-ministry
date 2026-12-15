-- A saved snapshot belongs to one manual in one study cycle. Legacy grade
-- items and attendance observations remain available in their original tables.
create table public.formation_module_attendance_grades (
  study_cycle_id uuid not null,
  module_id uuid not null,
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  sessions jsonb not null check (jsonb_typeof(sessions) = 'object'),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  revision uuid not null default gen_random_uuid(),
  primary key (study_cycle_id, module_id),
  foreign key (study_cycle_id, module_id)
    references public.formation_study_cycle_modules(study_cycle_id, module_id) on delete cascade
);

alter table public.formation_module_attendance_grades enable row level security;
revoke all on public.formation_module_attendance_grades from public, anon, authenticated;
grant select on public.formation_module_attendance_grades to authenticated;
create policy formation_module_attendance_grades_read
  on public.formation_module_attendance_grades for select to authenticated using (true);

create function public.preview_module_attendance_grade(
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

create function public.save_module_attendance_grade(
  p_study_cycle_id uuid, p_module_id uuid,
  p_starts_on date, p_ends_on date, p_sessions jsonb,
  p_preview jsonb, p_revision uuid default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_revision uuid;
  v_result jsonb;
  v_saved public.formation_module_attendance_grades;
begin
  if not public.has_module_write_permission('formation') then
    raise exception 'No tienes permiso para guardar notas de Formación.' using errcode = '42501';
  end if;

  -- Serialize saves for the same cycle and manual, including the first save.
  perform 1 from public.formation_study_cycle_modules
    where study_cycle_id = p_study_cycle_id and module_id = p_module_id for update;

  select revision into v_revision from public.formation_module_attendance_grades
    where study_cycle_id = p_study_cycle_id and module_id = p_module_id;
  if v_revision is distinct from p_revision then
    raise exception 'Otra persona guardó cambios. Recarga el período y revisa los cultos.';
  end if;

  v_result := public.preview_module_attendance_grade(p_study_cycle_id, p_module_id, p_starts_on, p_ends_on, p_sessions);
  if v_result is distinct from p_preview then
    raise exception 'La asistencia, las matrículas o el plan cambiaron. Vuelve a generar la vista previa.';
  end if;

  insert into public.formation_module_attendance_grades (
    study_cycle_id, module_id, starts_on, ends_on, sessions, result
  ) values (
    p_study_cycle_id, p_module_id, p_starts_on, p_ends_on, p_sessions, v_result
  )
  on conflict (study_cycle_id, module_id) do update
    set starts_on = excluded.starts_on, ends_on = excluded.ends_on,
        sessions = excluded.sessions, result = excluded.result, revision = excluded.revision
  returning * into v_saved;
  return to_jsonb(v_saved);
end;
$$;

revoke execute on function public.preview_module_attendance_grade(uuid, uuid, date, date, jsonb) from public, anon;
revoke execute on function public.save_module_attendance_grade(uuid, uuid, date, date, jsonb, jsonb, uuid) from public, anon;
grant execute on function public.preview_module_attendance_grade(uuid, uuid, date, date, jsonb) to authenticated;
grant execute on function public.save_module_attendance_grade(uuid, uuid, date, date, jsonb, jsonb, uuid) to authenticated;
