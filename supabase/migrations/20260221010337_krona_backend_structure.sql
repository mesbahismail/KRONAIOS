-- Krona backend core schema
-- Tables: personal, work, tasks, projects, routine, invoices, finances, reminders

create type public.krona_occurrence as enum (
  'none',
  'daily',
  'weekly',
  'monthly',
  'yearly',
  'custom'
);

create type public.krona_finance_type as enum (
  'income',
  'expense'
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.personal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  email_address text not null,
  city text,
  country text,
  timezone text,
  birthday date,
  profession text,
  work_hours_target_daily numeric(4,2) not null default 0,
  goal text,
  working_days smallint[] not null default array[1,2,3,4,5],
  vacation_days smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint personal_work_hours_target_daily_check
    check (work_hours_target_daily >= 0 and work_hours_target_daily <= 24),
  constraint personal_vacation_days_check
    check (vacation_days >= 0 and vacation_days <= 366)
);

create table public.work (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  work_date date not null default current_date,
  hours_worked_daily numeric(4,2) not null default 0,
  hours_rested_daily numeric(4,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_hours_worked_daily_check
    check (hours_worked_daily >= 0 and hours_worked_daily <= 24),
  constraint work_hours_rested_daily_check
    check (hours_rested_daily >= 0 and hours_rested_daily <= 24),
  constraint work_user_day_unique unique (user_id, work_date)
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  deadline date,
  time_assigned_minutes integer not null default 0,
  time_worked_minutes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_time_assigned_minutes_check
    check (time_assigned_minutes >= 0),
  constraint projects_time_worked_minutes_check
    check (time_worked_minutes >= 0)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  name text not null,
  time_assigned_minutes integer not null default 0,
  total_time_worked_minutes integer not null default 0,
  deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_time_assigned_minutes_check
    check (time_assigned_minutes >= 0),
  constraint tasks_total_time_worked_minutes_check
    check (total_time_worked_minutes >= 0)
);

create table public.routine (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  version integer not null default 1,
  activity_name text not null,
  activity_start_time time not null,
  activity_end_time time not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routine_version_check check (version > 0),
  constraint routine_activity_time_order_check
    check (activity_end_time > activity_start_time)
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null,
  date_created date not null default current_date,
  due_date date,
  occurrence public.krona_occurrence not null default 'none',
  amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invoices_amount_check check (amount >= 0)
);

create table public.finances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  date_created date not null default current_date,
  type public.krona_finance_type not null,
  amount numeric(12,2) not null default 0,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint finances_amount_check check (amount >= 0)
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  date_created date not null default current_date,
  due_date timestamptz,
  occurrence public.krona_occurrence not null default 'none',
  type text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index personal_user_id_idx on public.personal (user_id);
create index work_user_id_idx on public.work (user_id);
create index work_work_date_idx on public.work (work_date);
create index projects_user_id_idx on public.projects (user_id);
create index tasks_user_id_idx on public.tasks (user_id);
create index tasks_project_id_idx on public.tasks (project_id);
create index tasks_deadline_idx on public.tasks (deadline);
create index routine_user_id_idx on public.routine (user_id);
create index invoices_user_id_idx on public.invoices (user_id);
create index invoices_due_date_idx on public.invoices (due_date);
create index finances_user_id_idx on public.finances (user_id);
create index reminders_user_id_idx on public.reminders (user_id);
create index reminders_due_date_idx on public.reminders (due_date);

drop trigger if exists set_personal_updated_at on public.personal;
create trigger set_personal_updated_at
before update on public.personal
for each row execute function public.set_updated_at();

drop trigger if exists set_work_updated_at on public.work;
create trigger set_work_updated_at
before update on public.work
for each row execute function public.set_updated_at();

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

drop trigger if exists set_routine_updated_at on public.routine;
create trigger set_routine_updated_at
before update on public.routine
for each row execute function public.set_updated_at();

drop trigger if exists set_invoices_updated_at on public.invoices;
create trigger set_invoices_updated_at
before update on public.invoices
for each row execute function public.set_updated_at();

drop trigger if exists set_finances_updated_at on public.finances;
create trigger set_finances_updated_at
before update on public.finances
for each row execute function public.set_updated_at();

drop trigger if exists set_reminders_updated_at on public.reminders;
create trigger set_reminders_updated_at
before update on public.reminders
for each row execute function public.set_updated_at();

create or replace function public.handle_new_krona_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.personal (user_id, email_address, first_name, last_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'first_name', ''),
    coalesce(new.raw_user_meta_data->>'last_name', '')
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_krona on auth.users;
create trigger on_auth_user_created_krona
after insert on auth.users
for each row execute procedure public.handle_new_krona_user();

alter table public.personal enable row level security;
alter table public.work enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.routine enable row level security;
alter table public.invoices enable row level security;
alter table public.finances enable row level security;
alter table public.reminders enable row level security;

create policy "Users can view own personal" on public.personal
for select using (auth.uid() = user_id);
create policy "Users can insert own personal" on public.personal
for insert with check (auth.uid() = user_id);
create policy "Users can update own personal" on public.personal
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own personal" on public.personal
for delete using (auth.uid() = user_id);

create policy "Users can view own work" on public.work
for select using (auth.uid() = user_id);
create policy "Users can insert own work" on public.work
for insert with check (auth.uid() = user_id);
create policy "Users can update own work" on public.work
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own work" on public.work
for delete using (auth.uid() = user_id);

create policy "Users can view own projects" on public.projects
for select using (auth.uid() = user_id);
create policy "Users can insert own projects" on public.projects
for insert with check (auth.uid() = user_id);
create policy "Users can update own projects" on public.projects
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own projects" on public.projects
for delete using (auth.uid() = user_id);

create policy "Users can view own tasks" on public.tasks
for select using (auth.uid() = user_id);
create policy "Users can insert own tasks" on public.tasks
for insert with check (auth.uid() = user_id);
create policy "Users can update own tasks" on public.tasks
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own tasks" on public.tasks
for delete using (auth.uid() = user_id);

create policy "Users can view own routine" on public.routine
for select using (auth.uid() = user_id);
create policy "Users can insert own routine" on public.routine
for insert with check (auth.uid() = user_id);
create policy "Users can update own routine" on public.routine
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own routine" on public.routine
for delete using (auth.uid() = user_id);

create policy "Users can view own invoices" on public.invoices
for select using (auth.uid() = user_id);
create policy "Users can insert own invoices" on public.invoices
for insert with check (auth.uid() = user_id);
create policy "Users can update own invoices" on public.invoices
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own invoices" on public.invoices
for delete using (auth.uid() = user_id);

create policy "Users can view own finances" on public.finances
for select using (auth.uid() = user_id);
create policy "Users can insert own finances" on public.finances
for insert with check (auth.uid() = user_id);
create policy "Users can update own finances" on public.finances
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own finances" on public.finances
for delete using (auth.uid() = user_id);

create policy "Users can view own reminders" on public.reminders
for select using (auth.uid() = user_id);
create policy "Users can insert own reminders" on public.reminders
for insert with check (auth.uid() = user_id);
create policy "Users can update own reminders" on public.reminders
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own reminders" on public.reminders
for delete using (auth.uid() = user_id);
