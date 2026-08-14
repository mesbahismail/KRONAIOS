-- Fix AI usage meter reliability:
-- 1) Ensure token columns exist (safe if 20260805190000 was never applied)
-- 2) Always return one detail row (avoids empty RPC results → "0 tokens")
-- 3) Store spend at micro-dollar precision so gpt-4o-mini costs accumulate
-- 4) Ensure record_ai_usage exists for service-role token accounting

alter table public.ai_usage_months
  add column if not exists prompt_tokens bigint not null default 0,
  add column if not exists completion_tokens bigint not null default 0;

alter table public.ai_usage_months
  alter column spent_usd type numeric(12, 6)
  using spent_usd::numeric(12, 6);

create or replace function public.get_ai_usage_month_detail(
  p_user_id uuid,
  p_month_key text
)
returns table (
  spent_usd numeric,
  prompt_tokens bigint,
  completion_tokens bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and auth.uid() <> p_user_id then
    raise exception 'Not authorized to read this usage record';
  end if;

  return query
  select
    coalesce(
      (
        select m.spent_usd
        from public.ai_usage_months m
        where m.user_id = p_user_id and m.month_key = p_month_key
      ),
      0
    )::numeric,
    coalesce(
      (
        select m.prompt_tokens
        from public.ai_usage_months m
        where m.user_id = p_user_id and m.month_key = p_month_key
      ),
      0
    )::bigint,
    coalesce(
      (
        select m.completion_tokens
        from public.ai_usage_months m
        where m.user_id = p_user_id and m.month_key = p_month_key
      ),
      0
    )::bigint;
end;
$$;

revoke all on function public.get_ai_usage_month_detail(uuid, text) from public;
revoke all on function public.get_ai_usage_month_detail(uuid, text) from anon;
grant execute on function public.get_ai_usage_month_detail(uuid, text) to authenticated;
grant execute on function public.get_ai_usage_month_detail(uuid, text) to service_role;

create or replace function public.record_ai_usage(
  p_user_id uuid,
  p_month_key text,
  p_amount_usd numeric,
  p_prompt_tokens bigint default 0,
  p_completion_tokens bigint default 0
)
returns table (
  spent_usd numeric,
  prompt_tokens bigint,
  completion_tokens bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_amount numeric := greatest(coalesce(p_amount_usd, 0), 0);
  v_prompt bigint := greatest(coalesce(p_prompt_tokens, 0), 0);
  v_completion bigint := greatest(coalesce(p_completion_tokens, 0), 0);
begin
  if v_amount = 0 and v_prompt = 0 and v_completion = 0 then
    return query select * from public.get_ai_usage_month_detail(p_user_id, p_month_key);
    return;
  end if;

  return query
  insert into public.ai_usage_months as m (
    user_id,
    month_key,
    spent_usd,
    prompt_tokens,
    completion_tokens
  )
  values (p_user_id, p_month_key, v_amount, v_prompt, v_completion)
  on conflict (user_id, month_key) do update
  set
    spent_usd = m.spent_usd + excluded.spent_usd,
    prompt_tokens = m.prompt_tokens + excluded.prompt_tokens,
    completion_tokens = m.completion_tokens + excluded.completion_tokens
  returning m.spent_usd::numeric, m.prompt_tokens::bigint, m.completion_tokens::bigint;
end;
$$;

revoke all on function public.record_ai_usage(uuid, text, numeric, bigint, bigint) from public;
revoke all on function public.record_ai_usage(uuid, text, numeric, bigint, bigint) from anon, authenticated;
grant execute on function public.record_ai_usage(uuid, text, numeric, bigint, bigint) to service_role;
