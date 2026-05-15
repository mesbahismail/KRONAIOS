alter table public.tasks
add column if not exists reminder boolean not null default false;
