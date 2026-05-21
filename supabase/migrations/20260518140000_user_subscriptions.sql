-- Paid access: Lemon Squeezy subscription (7-day trial configured on the product).

create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null default 'inactive',
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  ends_at timestamptz,
  lemon_subscription_id text unique,
  lemon_customer_id text,
  lemon_order_id text,
  variant_id text,
  portal_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_subscriptions_status_check check (
    status in (
      'inactive',
      'trialing',
      'active',
      'past_due',
      'cancelled',
      'expired',
      'paused'
    )
  )
);

create index if not exists user_subscriptions_lemon_subscription_id_idx
  on public.user_subscriptions (lemon_subscription_id)
  where lemon_subscription_id is not null;

drop trigger if exists set_user_subscriptions_updated_at on public.user_subscriptions;
create trigger set_user_subscriptions_updated_at
before update on public.user_subscriptions
for each row execute function public.set_updated_at();

alter table public.user_subscriptions enable row level security;

create policy "Users can view own subscription"
  on public.user_subscriptions
  for select
  using (auth.uid() = user_id);

-- Backfill existing accounts as inactive until they subscribe.
insert into public.user_subscriptions (user_id, status)
select id, 'inactive'
from auth.users
on conflict (user_id) do nothing;

-- Ensure every new auth user has a subscription row (inactive until checkout webhook).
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

  insert into public.user_subscriptions (user_id, status)
  values (new.id, 'inactive')
  on conflict (user_id) do nothing;

  return new;
end;
$$;
