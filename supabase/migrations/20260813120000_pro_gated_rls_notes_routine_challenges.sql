-- Pro-gated RLS for premium tables (notes, routine, challenges).
-- Mirrors lib/subscription.ts hasAppAccess / getAccessBlockReason period rules.

create or replace function public.krona_user_has_pro_access(check_uid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  sub_status text;
  trial_ends timestamptz;
  period_end timestamptz;
  ends_at timestamptz;
  now_ts timestamptz := now();
begin
  if check_uid is null then
    return false;
  end if;

  if exists (
    select 1 from public.profiles p
    where p.id = check_uid and p.role = 'admin'
  ) then
    return true;
  end if;

  select
    s.status::text,
    s.trial_ends_at,
    s.current_period_end,
    s.ends_at
  into sub_status, trial_ends, period_end, ends_at
  from public.user_subscriptions s
  where s.user_id = check_uid;

  if not found or sub_status is null or sub_status = 'inactive' then
    return false;
  end if;

  if sub_status in ('past_due', 'expired', 'paused') then
    return false;
  end if;

  if sub_status = 'trialing' then
    return trial_ends is not null and trial_ends > now_ts;
  end if;

  if sub_status = 'active' then
    return coalesce(period_end, trial_ends) is not null
      and coalesce(period_end, trial_ends) > now_ts;
  end if;

  if sub_status = 'cancelled' then
    -- Cancelled during an active trial ends immediately.
    if trial_ends is not null and trial_ends > now_ts then
      return false;
    end if;
    return coalesce(ends_at, period_end) is not null
      and coalesce(ends_at, period_end) > now_ts;
  end if;

  return false;
end;
$$;

revoke all on function public.krona_user_has_pro_access(uuid) from public;
grant execute on function public.krona_user_has_pro_access(uuid) to authenticated;

-- notes
drop policy if exists "Users can view own notes" on public.notes;
drop policy if exists "Users can insert own notes" on public.notes;
drop policy if exists "Users can update own notes" on public.notes;
drop policy if exists "Users can delete own notes" on public.notes;
create policy "Users can view own notes" on public.notes
  for select using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can insert own notes" on public.notes
  for insert with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can update own notes" on public.notes
  for update using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  ) with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can delete own notes" on public.notes
  for delete using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );

-- routine
drop policy if exists "Users can view own routine" on public.routine;
drop policy if exists "Users can insert own routine" on public.routine;
drop policy if exists "Users can update own routine" on public.routine;
drop policy if exists "Users can delete own routine" on public.routine;
create policy "Users can view own routine" on public.routine
  for select using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can insert own routine" on public.routine
  for insert with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can update own routine" on public.routine
  for update using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  ) with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can delete own routine" on public.routine
  for delete using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );

-- routine_schedule
drop policy if exists "Users can view own routine_schedule" on public.routine_schedule;
drop policy if exists "Users can insert own routine_schedule" on public.routine_schedule;
drop policy if exists "Users can update own routine_schedule" on public.routine_schedule;
drop policy if exists "Users can delete own routine_schedule" on public.routine_schedule;
create policy "Users can view own routine_schedule" on public.routine_schedule
  for select using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can insert own routine_schedule" on public.routine_schedule
  for insert with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can update own routine_schedule" on public.routine_schedule
  for update using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  ) with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can delete own routine_schedule" on public.routine_schedule
  for delete using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );

-- daily_challenges
drop policy if exists "Users can view own daily challenges" on public.daily_challenges;
drop policy if exists "Users can insert own daily challenges" on public.daily_challenges;
drop policy if exists "Users can update own daily challenges" on public.daily_challenges;
drop policy if exists "Users can delete own daily challenges" on public.daily_challenges;
create policy "Users can view own daily challenges" on public.daily_challenges
  for select using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can insert own daily challenges" on public.daily_challenges
  for insert with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can update own daily challenges" on public.daily_challenges
  for update using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  ) with check (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
create policy "Users can delete own daily challenges" on public.daily_challenges
  for delete using (
    (select auth.uid()) = user_id
    and public.krona_user_has_pro_access((select auth.uid()))
  );
