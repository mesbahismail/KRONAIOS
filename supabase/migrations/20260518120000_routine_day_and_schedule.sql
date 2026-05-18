-- Per-day routines (JS weekday: 0=Sunday .. 6=Saturday). NULL = legacy single schedule for all days.
alter table public.routine
  add column if not exists day_of_week smallint;

alter table public.routine
  add constraint routine_day_of_week_check
  check (day_of_week is null or (day_of_week >= 0 and day_of_week <= 6));

create index if not exists routine_user_day_idx on public.routine (user_id, day_of_week);

-- Optional display name per user per weekday
create table if not exists public.routine_schedule (
  user_id uuid not null references auth.users (id) on delete cascade,
  day_of_week smallint not null check (day_of_week >= 0 and day_of_week <= 6),
  title text not null default 'My routine',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day_of_week)
);

create index if not exists routine_schedule_user_id_idx on public.routine_schedule (user_id);

drop trigger if exists set_routine_schedule_updated_at on public.routine_schedule;
create trigger set_routine_schedule_updated_at
before update on public.routine_schedule
for each row execute function public.set_updated_at();

alter table public.routine_schedule enable row level security;

create policy "Users can view own routine_schedule" on public.routine_schedule
  for select using (auth.uid() = user_id);

create policy "Users can insert own routine_schedule" on public.routine_schedule
  for insert with check (auth.uid() = user_id);

create policy "Users can update own routine_schedule" on public.routine_schedule
  for update using (auth.uid() = user_id);

create policy "Users can delete own routine_schedule" on public.routine_schedule
  for delete using (auth.uid() = user_id);
