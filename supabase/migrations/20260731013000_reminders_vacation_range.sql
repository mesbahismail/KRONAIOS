-- End date for vacation reminder periods.

alter table public.reminders
  add column if not exists vacation_end_date timestamptz;
