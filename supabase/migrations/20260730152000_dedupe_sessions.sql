-- Keep the earliest authoritative copy of each timer session, then prevent
-- concurrent tabs/backfills from inserting that same session again.

with duplicate_sessions as (
  select
    id,
    row_number() over (
      partition by user_id, started_at, duration_seconds, session_kind
      order by created_at asc, id asc
    ) as copy_number
  from public.sessions
)
delete from public.sessions
where id in (
  select id
  from duplicate_sessions
  where copy_number > 1
);

create unique index if not exists sessions_unique_completed_period
on public.sessions (user_id, started_at, duration_seconds, session_kind);
