-- Ensure feedback table, RLS policies, and role grants exist.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message text not null check (char_length(trim(message)) > 0),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_id_created_idx
  on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

drop policy if exists "Users can view own feedback" on public.feedback;
drop policy if exists "Users can insert own feedback" on public.feedback;

create policy "Users can view own feedback" on public.feedback
for select using (auth.uid() = user_id);

create policy "Users can insert own feedback" on public.feedback
for insert with check (auth.uid() = user_id);

grant select, insert on table public.feedback to authenticated;
