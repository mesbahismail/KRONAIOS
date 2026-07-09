-- Supabase linter: auth_rls_initplan
-- Wrap auth.uid() in (select auth.uid()) so Postgres evaluates it once per query,
-- not once per row. Semantics are unchanged.

-- profiles (uses id, not user_id)
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  using ((select auth.uid()) = id);

-- personal
drop policy if exists "Users can view own personal" on public.personal;
drop policy if exists "Users can insert own personal" on public.personal;
drop policy if exists "Users can update own personal" on public.personal;
drop policy if exists "Users can delete own personal" on public.personal;
create policy "Users can view own personal" on public.personal
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own personal" on public.personal
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own personal" on public.personal
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own personal" on public.personal
  for delete using ((select auth.uid()) = user_id);

-- work
drop policy if exists "Users can view own work" on public.work;
drop policy if exists "Users can insert own work" on public.work;
drop policy if exists "Users can update own work" on public.work;
drop policy if exists "Users can delete own work" on public.work;
create policy "Users can view own work" on public.work
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own work" on public.work
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own work" on public.work
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own work" on public.work
  for delete using ((select auth.uid()) = user_id);

-- projects
drop policy if exists "Users can view own projects" on public.projects;
drop policy if exists "Users can insert own projects" on public.projects;
drop policy if exists "Users can update own projects" on public.projects;
drop policy if exists "Users can delete own projects" on public.projects;
create policy "Users can view own projects" on public.projects
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own projects" on public.projects
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own projects" on public.projects
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own projects" on public.projects
  for delete using ((select auth.uid()) = user_id);

-- tasks
drop policy if exists "Users can view own tasks" on public.tasks;
drop policy if exists "Users can insert own tasks" on public.tasks;
drop policy if exists "Users can update own tasks" on public.tasks;
drop policy if exists "Users can delete own tasks" on public.tasks;
create policy "Users can view own tasks" on public.tasks
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own tasks" on public.tasks
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own tasks" on public.tasks
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own tasks" on public.tasks
  for delete using ((select auth.uid()) = user_id);

-- routine
drop policy if exists "Users can view own routine" on public.routine;
drop policy if exists "Users can insert own routine" on public.routine;
drop policy if exists "Users can update own routine" on public.routine;
drop policy if exists "Users can delete own routine" on public.routine;
create policy "Users can view own routine" on public.routine
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own routine" on public.routine
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own routine" on public.routine
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own routine" on public.routine
  for delete using ((select auth.uid()) = user_id);

-- invoices
drop policy if exists "Users can view own invoices" on public.invoices;
drop policy if exists "Users can insert own invoices" on public.invoices;
drop policy if exists "Users can update own invoices" on public.invoices;
drop policy if exists "Users can delete own invoices" on public.invoices;
create policy "Users can view own invoices" on public.invoices
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own invoices" on public.invoices
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own invoices" on public.invoices
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own invoices" on public.invoices
  for delete using ((select auth.uid()) = user_id);

-- finances
drop policy if exists "Users can view own finances" on public.finances;
drop policy if exists "Users can insert own finances" on public.finances;
drop policy if exists "Users can update own finances" on public.finances;
drop policy if exists "Users can delete own finances" on public.finances;
create policy "Users can view own finances" on public.finances
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own finances" on public.finances
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own finances" on public.finances
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own finances" on public.finances
  for delete using ((select auth.uid()) = user_id);

-- reminders
drop policy if exists "Users can view own reminders" on public.reminders;
drop policy if exists "Users can insert own reminders" on public.reminders;
drop policy if exists "Users can update own reminders" on public.reminders;
drop policy if exists "Users can delete own reminders" on public.reminders;
create policy "Users can view own reminders" on public.reminders
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own reminders" on public.reminders
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own reminders" on public.reminders
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own reminders" on public.reminders
  for delete using ((select auth.uid()) = user_id);

-- notes
drop policy if exists "Users can view own notes" on public.notes;
drop policy if exists "Users can insert own notes" on public.notes;
drop policy if exists "Users can update own notes" on public.notes;
drop policy if exists "Users can delete own notes" on public.notes;
create policy "Users can view own notes" on public.notes
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own notes" on public.notes
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own notes" on public.notes
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete own notes" on public.notes
  for delete using ((select auth.uid()) = user_id);

-- routine_schedule
drop policy if exists "Users can view own routine_schedule" on public.routine_schedule;
drop policy if exists "Users can insert own routine_schedule" on public.routine_schedule;
drop policy if exists "Users can update own routine_schedule" on public.routine_schedule;
drop policy if exists "Users can delete own routine_schedule" on public.routine_schedule;
create policy "Users can view own routine_schedule" on public.routine_schedule
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own routine_schedule" on public.routine_schedule
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own routine_schedule" on public.routine_schedule
  for update using ((select auth.uid()) = user_id);
create policy "Users can delete own routine_schedule" on public.routine_schedule
  for delete using ((select auth.uid()) = user_id);

-- daily_challenges
drop policy if exists "Users can view own daily challenges" on public.daily_challenges;
drop policy if exists "Users can insert own daily challenges" on public.daily_challenges;
drop policy if exists "Users can update own daily challenges" on public.daily_challenges;
drop policy if exists "Users can delete own daily challenges" on public.daily_challenges;
create policy "Users can view own daily challenges" on public.daily_challenges
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own daily challenges" on public.daily_challenges
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update own daily challenges" on public.daily_challenges
  for update using ((select auth.uid()) = user_id);
create policy "Users can delete own daily challenges" on public.daily_challenges
  for delete using ((select auth.uid()) = user_id);

-- user_subscriptions (select only)
drop policy if exists "Users can view own subscription" on public.user_subscriptions;
create policy "Users can view own subscription"
  on public.user_subscriptions
  for select
  using ((select auth.uid()) = user_id);

-- feedback (select + insert only)
drop policy if exists "Users can view own feedback" on public.feedback;
drop policy if exists "Users can insert own feedback" on public.feedback;
create policy "Users can view own feedback" on public.feedback
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own feedback" on public.feedback
  for insert with check ((select auth.uid()) = user_id);

-- sessions (select + insert + delete)
drop policy if exists "Users can view own sessions" on public.sessions;
drop policy if exists "Users can insert own sessions" on public.sessions;
drop policy if exists "Users can delete own sessions" on public.sessions;
create policy "Users can view own sessions" on public.sessions
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own sessions" on public.sessions
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can delete own sessions" on public.sessions
  for delete using ((select auth.uid()) = user_id);

-- events (select + insert only)
drop policy if exists "Users can view own events" on public.events;
drop policy if exists "Users can insert own events" on public.events;
create policy "Users can view own events" on public.events
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert own events" on public.events
  for insert with check ((select auth.uid()) = user_id);

-- Storage avatar policies
drop policy if exists "Authenticated users can upload own avatar" on storage.objects;
create policy "Authenticated users can upload own avatar"
  on storage.objects
  for insert
  with check (
    bucket_id = 'avatars'
    and (select auth.uid()) is not null
    and (select auth.uid()) = owner
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects
  for update
  using (bucket_id = 'avatars' and (select auth.uid()) = owner)
  with check (bucket_id = 'avatars' and (select auth.uid()) = owner);

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects
  for delete
  using (bucket_id = 'avatars' and (select auth.uid()) = owner);
