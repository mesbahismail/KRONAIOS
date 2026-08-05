-- Whether a Vacation reminder should automatically control Vacation Mode.
-- Existing Vacation reminders keep their current scheduled behavior.

alter table public.reminders
  add column if not exists activate_vacation_mode boolean not null default true;
