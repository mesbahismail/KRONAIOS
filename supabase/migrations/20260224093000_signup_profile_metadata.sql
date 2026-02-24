-- Populate additional personal profile fields from auth metadata on signup

create or replace function public.handle_new_krona_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb;
  parsed_daily_hours numeric(4,2);
  parsed_vacation_days smallint;
  parsed_working_days smallint[];
  parsed_birthday date;
begin
  meta := coalesce(new.raw_user_meta_data, '{}'::jsonb);

  parsed_daily_hours := case
    when coalesce(meta->>'daily_work_hours', '') ~ '^[0-9]+(\.[0-9]+)?$'
      then least(24::numeric, greatest(0::numeric, (meta->>'daily_work_hours')::numeric))
    else 0
  end;

  parsed_vacation_days := case
    when coalesce(meta->>'vacation_days', '') ~ '^[0-9]+$'
      then least(366, greatest(0, (meta->>'vacation_days')::integer))::smallint
    else 0
  end;

  parsed_birthday := case
    when coalesce(meta->>'birth_date', '') ~ '^\d{4}-\d{2}-\d{2}$'
      then (meta->>'birth_date')::date
    else null
  end;

  select coalesce(array_agg(day_num), array[1,2,3,4,5]::smallint[])
  into parsed_working_days
  from (
    select distinct elem::smallint as day_num
    from jsonb_array_elements_text(coalesce(meta->'working_days', '[]'::jsonb)) as elem
    where elem ~ '^[1-7]$'
    order by elem::smallint
  ) as days;

  insert into public.personal (
    user_id,
    email_address,
    first_name,
    last_name,
    birthday,
    profession,
    work_hours_target_daily,
    goal,
    working_days,
    vacation_days
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(meta->>'first_name', ''),
    coalesce(meta->>'last_name', ''),
    parsed_birthday,
    nullif(meta->>'job', ''),
    parsed_daily_hours,
    nullif(meta->>'goal', ''),
    parsed_working_days,
    parsed_vacation_days
  )
  on conflict (user_id) do update
  set
    email_address = excluded.email_address,
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    birthday = coalesce(excluded.birthday, public.personal.birthday),
    profession = coalesce(excluded.profession, public.personal.profession),
    work_hours_target_daily = coalesce(excluded.work_hours_target_daily, public.personal.work_hours_target_daily),
    goal = coalesce(excluded.goal, public.personal.goal),
    working_days = coalesce(excluded.working_days, public.personal.working_days),
    vacation_days = coalesce(excluded.vacation_days, public.personal.vacation_days);

  return new;
end;
$$;

-- Recreate trigger for clarity and idempotency
drop trigger if exists on_auth_user_created_krona on auth.users;
create trigger on_auth_user_created_krona
after insert on auth.users
for each row execute procedure public.handle_new_krona_user();
