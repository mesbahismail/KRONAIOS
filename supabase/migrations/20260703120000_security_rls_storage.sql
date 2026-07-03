-- Tighten profiles visibility: users should only read their own row (includes role/email).
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;

create policy "Users can view own profile"
  on public.profiles
  for select
  using (auth.uid() = id);

-- Avatar bucket: require authenticated owner on upload (was open to anyone).
drop policy if exists "Anyone can upload an avatar." on storage.objects;

create policy "Authenticated users can upload own avatar"
  on storage.objects
  for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid() is not null
    and auth.uid() = owner
  );

drop policy if exists "Anyone can update their own avatar." on storage.objects;

create policy "Users can update own avatar"
  on storage.objects
  for update
  using (bucket_id = 'avatars' and auth.uid() = owner)
  with check (bucket_id = 'avatars' and auth.uid() = owner);

create policy "Users can delete own avatar"
  on storage.objects
  for delete
  using (bucket_id = 'avatars' and auth.uid() = owner);
