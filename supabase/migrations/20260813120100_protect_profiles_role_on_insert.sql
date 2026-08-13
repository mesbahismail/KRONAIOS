-- Block client INSERT of profiles.role = admin (UPDATE was already protected).

create or replace function public.protect_profiles_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.role is distinct from 'user'
      and coalesce(auth.role(), '') <> 'service_role' then
      new.role := 'user';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    if coalesce(auth.role(), '') <> 'service_role' then
      new.role := old.role;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profiles_role_trigger on public.profiles;
create trigger protect_profiles_role_trigger
before insert or update on public.profiles
for each row execute function public.protect_profiles_role();
