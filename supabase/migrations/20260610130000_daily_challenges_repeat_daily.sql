-- Optional daily repeat for focus-time challenges.

alter table public.daily_challenges
  add column if not exists repeat_daily boolean not null default false;
