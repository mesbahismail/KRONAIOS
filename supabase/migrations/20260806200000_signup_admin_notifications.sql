-- Queue admin signup alerts when a profile row is created (auth.users → handle_new_user).
-- Processed by the app (immediate) and /api/cron/signup-notify (backup).

create table if not exists public.signup_admin_notifications (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  method text,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  last_error text
);

create index if not exists signup_admin_notifications_pending_idx
  on public.signup_admin_notifications (created_at)
  where notified_at is null;

comment on table public.signup_admin_notifications is
  'Outbound admin alert queue: email mesbahismailone@gmail.com (FEEDBACK_TO_EMAIL) on new profiles.';

alter table public.signup_admin_notifications enable row level security;

revoke all on table public.signup_admin_notifications from anon, authenticated;
grant all on table public.signup_admin_notifications to service_role;

create or replace function public.queue_signup_admin_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.signup_admin_notifications (
    user_id,
    email,
    full_name,
    method
  )
  values (
    new.id,
    nullif(trim(coalesce(new.email, '')), ''),
    nullif(
      trim(
        coalesce(
          nullif(trim(coalesce(new.full_name, '')), ''),
          trim(
            concat_ws(
              ' ',
              nullif(trim(coalesce(new.first_name, '')), ''),
              nullif(trim(coalesce(new.last_name, '')), '')
            )
          )
        )
      ),
      ''
    ),
    null
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists queue_signup_admin_notification_trigger on public.profiles;
create trigger queue_signup_admin_notification_trigger
  after insert on public.profiles
  for each row
  execute function public.queue_signup_admin_notification();

revoke all on function public.queue_signup_admin_notification() from public;
revoke all on function public.queue_signup_admin_notification() from anon, authenticated;
grant execute on function public.queue_signup_admin_notification() to service_role;
