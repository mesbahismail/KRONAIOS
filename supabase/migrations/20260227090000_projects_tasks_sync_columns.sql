alter table public.projects
add column if not exists reminder boolean not null default false;

alter table public.tasks
add column if not exists status text not null default 'pending'
  check (status in ('pending', 'done'));

alter table public.tasks
add column if not exists schedule_mode text not null default 'manual'
  check (schedule_mode in ('manual', 'deadline'));

alter table public.tasks
add column if not exists daily_goal_minutes integer not null default 0
  check (daily_goal_minutes >= 0);
