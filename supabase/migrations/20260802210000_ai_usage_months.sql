-- Krona AI monthly spend tracking (per-user cost cap enforcement).

create table if not exists public.ai_usage_months (
  user_id uuid not null references auth.users (id) on delete cascade,
  month_key text not null check (month_key ~ '^\d{4}-\d{2}$'),
  spent_usd numeric(10, 4) not null default 0 check (spent_usd >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, month_key)
);

create index if not exists ai_usage_months_user_id_idx
  on public.ai_usage_months (user_id);

drop trigger if exists set_ai_usage_months_updated_at on public.ai_usage_months;
create trigger set_ai_usage_months_updated_at
before update on public.ai_usage_months
for each row execute function public.set_updated_at();

alter table public.ai_usage_months enable row level security;

drop policy if exists "Users can view own AI usage" on public.ai_usage_months;
create policy "Users can view own AI usage" on public.ai_usage_months
for select using (auth.uid() = user_id);

revoke all on table public.ai_usage_months from anon;
grant select on table public.ai_usage_months to authenticated;

-- Read current-month spend for a user. Security definer so it can be read
-- from a service-role context; still checks auth.uid() for direct RPC calls
-- made from an authenticated session.
create or replace function public.get_ai_usage_month(
  p_user_id uuid,
  p_month_key text
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  result numeric(10, 4);
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'Not authorized to read this usage record';
  end if;

  select spent_usd into result
  from public.ai_usage_months
  where user_id = p_user_id and month_key = p_month_key;

  return coalesce(result, 0);
end;
$$;

revoke all on function public.get_ai_usage_month(uuid, text) from public;
revoke all on function public.get_ai_usage_month(uuid, text) from anon;
grant execute on function public.get_ai_usage_month(uuid, text) to authenticated;
grant execute on function public.get_ai_usage_month(uuid, text) to service_role;

-- Increment recorded spend for a user/month and return the new total.
-- Only the service role should call this (server-side cost accounting after
-- an OpenAI/ElevenLabs call completes).
create or replace function public.record_ai_spend(
  p_user_id uuid,
  p_month_key text,
  p_amount_usd numeric
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
declare
  result numeric(10, 4);
begin
  if p_amount_usd is null or p_amount_usd <= 0 then
    select spent_usd into result
    from public.ai_usage_months
    where user_id = p_user_id and month_key = p_month_key;
    return coalesce(result, 0);
  end if;

  insert into public.ai_usage_months (user_id, month_key, spent_usd)
  values (p_user_id, p_month_key, p_amount_usd)
  on conflict (user_id, month_key) do update
  set spent_usd = public.ai_usage_months.spent_usd + excluded.spent_usd
  returning spent_usd into result;

  return result;
end;
$$;

revoke all on function public.record_ai_spend(uuid, text, numeric) from public;
revoke all on function public.record_ai_spend(uuid, text, numeric) from anon, authenticated;
grant execute on function public.record_ai_spend(uuid, text, numeric) to service_role;
