-- App roles on profiles: admins bypass subscription gates (enforced in app + RLS helper).

alter table public.profiles
  add column if not exists role text not null default 'user';

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('user', 'admin'));

comment on column public.profiles.role is
  'App role: user (default) or admin (bypasses subscription requirements).';

-- Only the service role may change role (e.g. via SQL dashboard / migrations).
create or replace function public.protect_profiles_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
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
before update on public.profiles
for each row execute function public.protect_profiles_role();

-- Initial admin (idempotent; ensures profiles row exists)
insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  'admin'
from auth.users u
where lower(trim(u.email)) = lower('mesbahismailone@gmail.com')
on conflict (id) do update
set role = 'admin';

-- For policies / SQL: public.is_admin()
create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = uid
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin(uuid) from public;
grant execute on function public.is_admin(uuid) to authenticated, service_role;
