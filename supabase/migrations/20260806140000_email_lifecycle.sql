-- Lifecycle email preferences, sequence enrollments, and delivery events.

create table if not exists public.email_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  marketing_enabled boolean not null default true,
  product_updates_enabled boolean not null default true,
  onboarding_enabled boolean not null default true,
  pro_offers_enabled boolean not null default true,
  unsubscribed_at timestamptz,
  suppressed_at timestamptz,
  suppression_reason text,
  updated_at timestamptz not null default now(),
  constraint email_preferences_suppression_reason_check check (
    suppression_reason is null
    or suppression_reason in ('bounce', 'complaint', 'manual')
  )
);

create table if not exists public.email_sequence_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sequence_key text not null,
  status text not null default 'active',
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  cancelled_at timestamptz,
  external_automation_id text,
  metadata jsonb not null default '{}'::jsonb,
  constraint email_sequence_enrollments_sequence_key_check check (
    sequence_key in ('new_user_onboarding', 'free_to_pro', 'pro_onboarding')
  ),
  constraint email_sequence_enrollments_status_check check (
    status in ('active', 'completed', 'cancelled', 'paused')
  )
);

-- One enrollment per user per sequence (restart requires explicit delete in test mode).
create unique index if not exists email_sequence_enrollments_user_sequence_uidx
  on public.email_sequence_enrollments (user_id, sequence_key);

create index if not exists email_sequence_enrollments_status_idx
  on public.email_sequence_enrollments (status, sequence_key);

create table if not exists public.email_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  email_key text,
  sequence_key text,
  provider_message_id text,
  event_type text not null,
  idempotency_key text,
  metadata jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now(),
  constraint email_events_event_type_check check (
    event_type in (
      'enrolled',
      'cancelled',
      'sent',
      'delivered',
      'bounced',
      'complained',
      'opened',
      'clicked',
      'failed',
      'skipped',
      'suppressed'
    )
  )
);

create unique index if not exists email_events_idempotency_uidx
  on public.email_events (idempotency_key)
  where idempotency_key is not null;

create index if not exists email_events_user_occurred_idx
  on public.email_events (user_id, occurred_at desc);

create index if not exists email_events_provider_message_idx
  on public.email_events (provider_message_id)
  where provider_message_id is not null;

drop trigger if exists set_email_preferences_updated_at on public.email_preferences;
create trigger set_email_preferences_updated_at
before update on public.email_preferences
for each row execute function public.set_updated_at();

alter table public.email_preferences enable row level security;
alter table public.email_sequence_enrollments enable row level security;
alter table public.email_events enable row level security;

-- Users can read/update their own preferences (not enrollments/events — server/service role only).
create policy "Users can view own email preferences"
  on public.email_preferences
  for select
  using ((select auth.uid()) = user_id);

create policy "Users can update own email preferences"
  on public.email_preferences
  for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can insert own email preferences"
  on public.email_preferences
  for insert
  with check ((select auth.uid()) = user_id);

-- Enrollments and events: no client policies (service role / admin only).
-- Authenticated users may view their own event history for transparency.
create policy "Users can view own email events"
  on public.email_events
  for select
  using ((select auth.uid()) = user_id);

create policy "Users can view own sequence enrollments"
  on public.email_sequence_enrollments
  for select
  using ((select auth.uid()) = user_id);

grant select, insert, update on public.email_preferences to authenticated;
grant select on public.email_events to authenticated;
grant select on public.email_sequence_enrollments to authenticated;
