-- Daily challenges: task or focus-time goals with self-selected gift rewards.

create table if not exists public.daily_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  challenge_type text not null check (challenge_type in ('tasks', 'focus_minutes')),
  target_value integer not null check (target_value > 0),
  progress_value integer not null default 0 check (progress_value >= 0),
  task_ids uuid[] not null default '{}'::uuid[],
  gift_key text not null,
  challenge_date date not null default current_date,
  status text not null default 'active'
    check (status in ('active', 'completed', 'archived')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists daily_challenges_user_date_idx
  on public.daily_challenges (user_id, challenge_date desc, status);

create index if not exists daily_challenges_user_active_idx
  on public.daily_challenges (user_id, status)
  where status = 'active';

alter table public.daily_challenges enable row level security;

drop policy if exists "Users can view own daily challenges" on public.daily_challenges;
drop policy if exists "Users can insert own daily challenges" on public.daily_challenges;
drop policy if exists "Users can update own daily challenges" on public.daily_challenges;
drop policy if exists "Users can delete own daily challenges" on public.daily_challenges;

create policy "Users can view own daily challenges" on public.daily_challenges
for select using (auth.uid() = user_id);

create policy "Users can insert own daily challenges" on public.daily_challenges
for insert with check (auth.uid() = user_id);

create policy "Users can update own daily challenges" on public.daily_challenges
for update using (auth.uid() = user_id);

create policy "Users can delete own daily challenges" on public.daily_challenges
for delete using (auth.uid() = user_id);

grant select, insert, update, delete on table public.daily_challenges to authenticated;

drop trigger if exists daily_challenges_set_updated_at on public.daily_challenges;
create trigger daily_challenges_set_updated_at
before update on public.daily_challenges
for each row execute function public.set_updated_at();
