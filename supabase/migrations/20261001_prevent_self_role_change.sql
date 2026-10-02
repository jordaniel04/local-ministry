-- La cuenta conectada no puede cambiar su propio rol.
create or replace function public.prevent_self_role_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.id = auth.uid() and new.role is distinct from old.role then
    raise exception 'No puedes cambiar el rol de tu propia cuenta';
  end if;
  return new;
end; $$;
drop trigger if exists prevent_self_role_change on public.profiles;
create trigger prevent_self_role_change before update of role on public.profiles for each row execute function public.prevent_self_role_change();
