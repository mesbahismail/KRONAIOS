-- Email notification opt-in for Pro reminder due alerts.

alter table public.reminders
  add column if not exists email_notify boolean not null default false;

alter table public.reminders
  add column if not exists email_notified_at timestamptz;

comment on column public.reminders.email_notify is
  'When true, send a due reminder email to the account inbox (Pro).';

comment on column public.reminders.email_notified_at is
  'Last time a due reminder email was sent for the current due_date.';
