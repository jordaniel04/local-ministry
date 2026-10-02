-- Roles funcionales y permisos por módulo.
-- Administrador: control total. Gestor: opera módulos autorizados. Consulta: solo lectura.
update public.profiles set role = 'operator' where role = 'secretary';
update public.profiles set role = 'viewer' where role = 'pastor';

do $$ begin
  alter table public.profiles drop constraint if exists profiles_role_check;
  alter table public.profiles add constraint profiles_role_check check (role in ('admin','operator','viewer'));
exception when duplicate_object then null; end $$;

create table if not exists public.profile_module_permissions (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  module_key text not null check (module_key in ('attendance','formation','people','ministries','reports','settings')),
  can_write boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (profile_id, module_key)
);
alter table public.profile_module_permissions enable row level security;
drop policy if exists profile_module_permissions_read on public.profile_module_permissions;
create policy profile_module_permissions_read on public.profile_module_permissions for select to authenticated using (true);
drop policy if exists profile_module_permissions_admin on public.profile_module_permissions;
create policy profile_module_permissions_admin on public.profile_module_permissions for all to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create or replace function public.has_module_write_permission(target_module text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  or exists (select 1 from public.profiles p join public.profile_module_permissions mp on mp.profile_id = p.id where p.id = auth.uid() and p.role = 'operator' and mp.module_key = target_module and mp.can_write);
$$;

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('INSERT','UPDATE','DELETE','LOGIN','LOGOUT')),
  table_name text,
  record_id text,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_log enable row level security;
drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log for select to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

create or replace function public.write_audit_log() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log(actor_id, action, table_name, record_id, old_data, new_data)
  values (auth.uid(), TG_OP, TG_TABLE_NAME,
    coalesce((to_jsonb(new)->>'id'), (to_jsonb(old)->>'id')),
    case when TG_OP in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when TG_OP in ('INSERT','UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end; $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','people','attendance_sessions','attendance_records','formation_module_enrollments','formation_expositions','assessment_scores'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists audit_%s on public.%I', t, t);
      execute format('create trigger audit_%s after insert or update or delete on public.%I for each row execute function public.write_audit_log()', t, t);
    end if;
  end loop;
end $$;
