-- Starred / prioritized tasks appear at the top of the pending list.
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS prioritized boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.tasks.prioritized IS
  'When true, task is pinned to the top of its project pending list.';
