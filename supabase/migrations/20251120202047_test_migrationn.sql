-- Create a table for public profiles
create table profile_test (
  id uuid references auth.users not null primary key,
  updated_at timestamp with time zone,
  username text unique,
  full_name text,
  avatar_url text,
  website text,

  constraint username_length check (char_length(username) >= 3)
);
-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/database/postgres/row-level-security for more details.
alter table profile_test
  enable row level security;

create policy "Public profiles are viewable by everyone." on profile_test
  for select using (true);

create policy "Users can insert their own profile." on profile_test
  for insert with check ((select auth.uid()) = id);

create policy "Users can update own profile." on profile_test
  for update using ((select auth.uid()) = id);
