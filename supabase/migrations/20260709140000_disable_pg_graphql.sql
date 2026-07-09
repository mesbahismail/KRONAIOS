-- Supabase linter: pg_graphql_authenticated_table_exposed (0027)
-- Project ref: wrwtagaixdnduugoouvf
--
-- Krona uses the Supabase JS client (PostgREST /rest/v1), not /graphql/v1.
-- pg_graphql exposes table/column metadata via introspection whenever
-- authenticated has SELECT — even with RLS. Dropping the extension clears
-- lints 0026 and 0027 without changing PostgREST access.
--
-- If DROP is blocked on hosted Supabase, disable pg_graphql under
-- Database → Extensions in the dashboard, then re-run the linter.

-- Prior migration used a schema comment; it does not satisfy the linter.
comment on schema public is null;

do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'graphql'
      and p.proname = 'resolve'
  ) then
    revoke all on function graphql.resolve from public, anon, authenticated;
    revoke usage on schema graphql from public, anon, authenticated;
  end if;
exception
  when undefined_function then null;
  when invalid_schema_name then null;
end
$$;

drop extension if exists pg_graphql;
