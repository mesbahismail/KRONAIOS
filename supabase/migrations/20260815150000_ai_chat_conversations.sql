-- Cloud AI chat history (shared by web + native clients).

create table if not exists public.ai_chat_conversations (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  title text not null default 'New chat',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  constraint ai_chat_conversations_id_len check (char_length(id) between 1 and 80),
  constraint ai_chat_conversations_title_len check (char_length(title) between 1 and 120)
);

create index if not exists ai_chat_conversations_user_updated_idx
  on public.ai_chat_conversations (user_id, updated_at desc);

drop trigger if exists set_ai_chat_conversations_updated_at on public.ai_chat_conversations;
create trigger set_ai_chat_conversations_updated_at
before update on public.ai_chat_conversations
for each row execute function public.set_updated_at();

alter table public.ai_chat_conversations enable row level security;

drop policy if exists "Users can view own AI chats" on public.ai_chat_conversations;
drop policy if exists "Users can insert own AI chats" on public.ai_chat_conversations;
drop policy if exists "Users can update own AI chats" on public.ai_chat_conversations;
drop policy if exists "Users can delete own AI chats" on public.ai_chat_conversations;

create policy "Users can view own AI chats"
  on public.ai_chat_conversations
  for select using ((select auth.uid()) = user_id);

create policy "Users can insert own AI chats"
  on public.ai_chat_conversations
  for insert with check ((select auth.uid()) = user_id);

create policy "Users can update own AI chats"
  on public.ai_chat_conversations
  for update using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own AI chats"
  on public.ai_chat_conversations
  for delete using ((select auth.uid()) = user_id);

revoke all on table public.ai_chat_conversations from anon;
grant select, insert, update, delete on table public.ai_chat_conversations to authenticated;
grant select, insert, update, delete on table public.ai_chat_conversations to service_role;
