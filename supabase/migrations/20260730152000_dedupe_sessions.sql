-- Keep the earliest authoritative copy of each timer session, then prevent
-- concurrent tabs/backfills from inserting that same session again.

-- One-off full scan of `sessions`; the default statement timeout is too short.
set statement_timeout = '30min';

with keepers as (
  select distinct on (user_id, started_at, duration_seconds, session_kind) id
  from public.sessions
  order by user_id, started_at, duration_seconds, session_kind, created_at asc, id asc
)
delete from public.sessions s
where not exists (
  select 1
  from keepers k
  where k.id = s.id
);

create unique index if not exists sessions_unique_completed_period
on public.sessions (user_id, started_at, duration_seconds, session_kind);
