-- A user may have at most one project named "Undefined".
-- The project remains an ordinary deletable project; the app recreates it on demand.

create unique index if not exists projects_one_undefined_per_user_idx
  on public.projects (user_id, lower(btrim(name)))
  where lower(btrim(name)) = 'undefined';
