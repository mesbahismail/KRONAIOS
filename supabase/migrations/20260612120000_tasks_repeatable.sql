-- Daily-repeatable tasks (used in routines and reset each calendar day).
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS repeatable boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.tasks.repeatable IS
  'When true, task is a daily template: resets to pending on a new local calendar day after completion.';
