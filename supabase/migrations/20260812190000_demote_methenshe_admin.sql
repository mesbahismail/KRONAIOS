-- Demote methenshe@gmail.com from admin to normal user.

update public.profiles p
set role = 'user'
from auth.users u
where p.id = u.id
  and lower(trim(u.email)) = lower('methenshe@gmail.com')
  and p.role is distinct from 'user';
