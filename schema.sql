-- Run this entire file in Supabase Dashboard > SQL Editor.
-- The shared account is the only authenticated account allowed to use these tables.
create extension if not exists pgcrypto;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sender_name text not null check (sender_name in ('Anik','Maliha')),
  body text not null check (char_length(body) between 1 and 4000),
  reply_to uuid references public.messages(id) on delete set null,
  reaction text,
  seen_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.messages enable row level security;

drop policy if exists "shared account can read messages" on public.messages;
create policy "shared account can read messages"
on public.messages for select to authenticated
using (auth.uid() = user_id OR user_id = (select id from auth.users where email = 'aniha-private@example.com'));

drop policy if exists "shared account can send messages" on public.messages;
create policy "shared account can send messages"
on public.messages for insert to authenticated
with check (
  auth.uid() = user_id
  and exists (select 1 from auth.users u where u.id = auth.uid() and u.email = 'aniha-private@example.com')
);

drop policy if exists "shared account can update messages" on public.messages;
create policy "shared account can update messages"
on public.messages for update to authenticated
using (exists (select 1 from auth.users u where u.id = auth.uid() and u.email = 'aniha-private@example.com'))
with check (exists (select 1 from auth.users u where u.id = auth.uid() and u.email = 'aniha-private@example.com'));

drop policy if exists "shared account can delete messages" on public.messages;
create policy "shared account can delete messages"
on public.messages for delete to authenticated
using (exists (select 1 from auth.users u where u.id = auth.uid() and u.email = 'aniha-private@example.com'));

create index if not exists messages_created_at_idx on public.messages(created_at);
create index if not exists messages_reply_to_idx on public.messages(reply_to);

-- Enable Realtime for messages:
alter publication supabase_realtime add table public.messages;
