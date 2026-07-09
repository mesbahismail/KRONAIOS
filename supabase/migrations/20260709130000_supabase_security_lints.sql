-- Supabase linter fixes (security):
-- 1. function_search_path_mutable — set_updated_at
-- 2. pg_graphql_* — app uses PostgREST, not GraphQL; disable schema exposure
-- 3. anon/authenticated security definer RPC — revoke EXECUTE on trigger/internal helpers

-- 1. Immutable search_path on shared trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2. This app uses the Supabase JS client (PostgREST), not pg_graphql.
comment on schema public is '@graphql({"enabled": false})';

-- Belt-and-suspenders: anon must not read user tables (RLS is not enough for schema discovery).
revoke all on table public.daily_challenges from anon;
revoke all on table public.events from anon;
revoke all on table public.feedback from anon;
revoke all on table public.finances from anon;
revoke all on table public.invoices from anon;
revoke all on table public.notes from anon;
revoke all on table public.personal from anon;
revoke all on table public.profiles from anon;
revoke all on table public.projects from anon;
revoke all on table public.reminders from anon;
revoke all on table public.routine from anon;
revoke all on table public.routine_schedule from anon;
revoke all on table public.sessions from anon;
revoke all on table public.tasks from anon;
revoke all on table public.user_subscriptions from anon;
revoke all on table public.work from anon;

-- 3. Trigger / internal SECURITY DEFINER helpers — not callable via PostgREST RPC.
revoke all on function public.handle_new_krona_user() from public;
revoke all on function public.handle_new_krona_user() from anon, authenticated;
grant execute on function public.handle_new_krona_user() to service_role;

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon, authenticated;
grant execute on function public.handle_new_user() to service_role;

revoke all on function public.protect_profiles_role() from public;
revoke all on function public.protect_profiles_role() from anon, authenticated;
grant execute on function public.protect_profiles_role() to service_role;

revoke all on function public.is_admin(uuid) from public;
revoke all on function public.is_admin(uuid) from anon, authenticated;
grant execute on function public.is_admin(uuid) to service_role;
