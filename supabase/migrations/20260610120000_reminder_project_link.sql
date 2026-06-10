-- Link reminders to projects for deadline sync and navigation.

alter table public.reminders
  add column if not exists project_id uuid references public.projects (id) on delete cascade;

create index if not exists reminders_project_id_idx
  on public.reminders (project_id)
  where project_id is not null;
