-- Record when a task was marked done (stable across later edits).

alter table public.tasks
  add column if not exists completed_at timestamptz;

comment on column public.tasks.completed_at is
  'When the task was marked done; null while pending.';

-- Backfill existing done tasks from updated_at (best available proxy).
update public.tasks
set completed_at = updated_at
where status = 'done'
  and completed_at is null;
