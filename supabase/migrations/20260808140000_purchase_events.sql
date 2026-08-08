-- GA4 purchase tracking receipts from Lemon Squeezy (one row per order).

create table if not exists public.purchase_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lemon_order_id text not null,
  value numeric(12, 2) not null,
  currency text not null default 'USD',
  item_id text not null,
  item_name text not null,
  variant_id text,
  source_event text,
  client_tracked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint purchase_events_value_non_negative check (value >= 0),
  constraint purchase_events_currency_len check (char_length(currency) = 3)
);

create unique index if not exists purchase_events_lemon_order_id_uidx
  on public.purchase_events (lemon_order_id);

create index if not exists purchase_events_user_pending_idx
  on public.purchase_events (user_id)
  where client_tracked_at is null;

alter table public.purchase_events enable row level security;

-- Users can read / mark their own rows as client-tracked.
create policy purchase_events_select_own
  on public.purchase_events
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy purchase_events_update_own_tracked
  on public.purchase_events
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Inserts only via service role (Lemon webhook).
revoke insert on public.purchase_events from authenticated, anon;
grant select, update on public.purchase_events to authenticated;
grant all on public.purchase_events to service_role;
