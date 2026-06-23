-- Grant admin role to chaabane.o@gmail.com (idempotent; requires auth.users row).

insert into public.profiles (id, email, full_name, role)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  'admin'
from auth.users u
where lower(trim(u.email)) = lower('chaabane.o@gmail.com')
on conflict (id) do update
set role = 'admin';
