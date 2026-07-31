-- Optional amount for subscription reminders.

alter table public.reminders
  add column if not exists subscription_value numeric(12, 2);
