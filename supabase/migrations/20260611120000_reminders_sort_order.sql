-- Manual reminder list order (drag-and-drop).
alter table public.reminders
  add column if not exists sort_order integer;

create index if not exists reminders_user_sort_order_idx
  on public.reminders (user_id, sort_order);
