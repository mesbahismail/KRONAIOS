-- Timer sessions, telemetry events, reminder task links, and user app settings.

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null,
  duration_seconds integer not null check (duration_seconds >= 0),
  session_kind text not null check (session_kind in ('work', 'rest')),
  task_id uuid references public.tasks (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_user_started_idx
  on public.sessions (user_id, started_at desc);

create index if not exists sessions_user_kind_idx
  on public.sessions (user_id, session_kind);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_name text not null,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index if not exists events_user_created_idx
  on public.events (user_id, created_at desc);

alter table public.reminders
  add column if not exists task_id uuid references public.tasks (id) on delete cascade;

create index if not exists reminders_task_id_idx
  on public.reminders (task_id)
  where task_id is not null;

alter table public.personal
  add column if not exists app_settings jsonb not null default '{}'::jsonb;

alter table public.sessions enable row level security;
alter table public.events enable row level security;

create policy "Users can view own sessions" on public.sessions
for select using (auth.uid() = user_id);

create policy "Users can insert own sessions" on public.sessions
for insert with check (auth.uid() = user_id);

create policy "Users can delete own sessions" on public.sessions
for delete using (auth.uid() = user_id);

create policy "Users can view own events" on public.events
for select using (auth.uid() = user_id);

create policy "Users can insert own events" on public.events
for insert with check (auth.uid() = user_id);
