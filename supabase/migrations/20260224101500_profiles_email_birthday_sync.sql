-- Add profile columns for email and birthday, and sync them from auth users metadata.

alter table public.profiles
  add column if not exists email text,
  add column if not exists birthday date,
  add column if not exists first_name text,
  add column if not exists last_name text;

create or replace function public.handle_new_user()
returns trigger
set search_path = ''
as $$
declare
  parsed_birthday date;
begin
  parsed_birthday := case
    when coalesce(new.raw_user_meta_data->>'birth_date', '') ~ '^\d{4}-\d{2}-\d{2}$'
      then (new.raw_user_meta_data->>'birth_date')::date
    else null
  end;

  insert into public.profiles (
    id,
    full_name,
    avatar_url,
    email,
    birthday,
    first_name,
    last_name
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.email, ''),
    parsed_birthday,
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', '')
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    email = excluded.email,
    birthday = coalesce(excluded.birthday, public.profiles.birthday),
    first_name = coalesce(excluded.first_name, public.profiles.first_name),
    last_name = coalesce(excluded.last_name, public.profiles.last_name),
    updated_at = now();

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Backfill existing rows where possible.
update public.profiles p
set
  email = coalesce(u.email, p.email),
  birthday = coalesce(
    case
      when coalesce(u.raw_user_meta_data->>'birth_date', '') ~ '^\d{4}-\d{2}-\d{2}$'
        then (u.raw_user_meta_data->>'birth_date')::date
      else null
    end,
    p.birthday
  ),
  first_name = coalesce(nullif(u.raw_user_meta_data->>'first_name', ''), p.first_name),
  last_name = coalesce(nullif(u.raw_user_meta_data->>'last_name', ''), p.last_name),
  full_name = coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), p.full_name)
from auth.users u
where p.id = u.id;
