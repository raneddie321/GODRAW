-- =====================================================================
-- GoDraw Messenger — initial schema
-- Gmail-powered messaging: users, conversations, messages, attachments,
-- encrypted Google tokens, RLS, storage buckets and realtime.
-- =====================================================================

create extension if not exists citext with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email extensions.citext not null unique,
  full_name text,
  avatar_url text,
  about text not null default 'Hey there! I am using GoDraw.',
  settings jsonb not null default '{}'::jsonb,
  gmail_connected boolean not null default false,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- OAuth tokens are encrypted by the app (AES-256-GCM) before being stored.
-- RLS is enabled with NO policies: only the service role can read/write.
create table public.google_tokens (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  scope text,
  gmail_history_id text,
  gmail_label_id text,
  last_synced_at timestamptz,
  sync_error text,
  updated_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text,
  avatar_url text,
  email_subject text not null,
  direct_key text unique,
  created_by uuid references public.profiles (id) on delete set null,
  last_message_at timestamptz,
  last_message_preview text,
  last_message_sender_email extensions.citext,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  email extensions.citext not null,
  user_id uuid references public.profiles (id) on delete set null,
  display_name text,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  last_read_at timestamptz,
  cleared_at timestamptz,
  archived boolean not null default false,
  muted boolean not null default false,
  pinned boolean not null default false,
  hidden boolean not null default false,
  gmail_thread_id text,
  primary key (conversation_id, email)
);

create index conversation_participants_user_idx on public.conversation_participants (user_id);
create index conversation_participants_email_idx on public.conversation_participants (email);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  sender_email extensions.citext not null,
  sender_name text,
  body text not null default '',
  kind text not null default 'text' check (kind in ('text', 'image', 'file', 'system')),
  source text not null default 'app' check (source in ('app', 'email')),
  status text not null default 'sent' check (status in ('sending', 'sent', 'failed')),
  error text,
  rfc_message_id text unique,
  gmail_message_id text,
  reply_to_id uuid references public.messages (id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index messages_conversation_created_idx on public.messages (conversation_id, created_at desc);
create index messages_body_trgm_idx on public.messages using gin (body extensions.gin_trgm_ops);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create index attachments_message_idx on public.attachments (message_id);
create index attachments_conversation_idx on public.attachments (conversation_id);

-- ---------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------

create or replace function public.is_conversation_member (conv uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_participants p
    where p.conversation_id = conv and p.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_conversation_member_text (conv text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when conv ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then public.is_conversation_member(conv::uuid)
    else false
  end;
$$;

create or replace function public.shares_conversation_with (other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_participants a
    join public.conversation_participants b on a.conversation_id = b.conversation_id
    where a.user_id = (select auth.uid()) and b.user_id = other
  );
$$;

create or replace function public.set_updated_at ()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger conversations_updated_at before update on public.conversations
  for each row execute function public.set_updated_at();
create trigger google_tokens_updated_at before update on public.google_tokens
  for each row execute function public.set_updated_at();

-- New auth user -> profile row, and link any pending conversation invites
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;

  update public.conversation_participants
     set user_id = new.id
   where email = new.email::extensions.citext and user_id is null;

  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Message preview text for the chat list
create or replace function public.message_preview (m public.messages)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when m.deleted_at is not null then '🚫 This message was deleted'
    when coalesce(m.body, '') <> '' then left(regexp_replace(m.body, '\s+', ' ', 'g'), 160)
    when m.kind = 'image' then '📷 Photo'
    when m.kind = 'file' then '📎 File'
    else ''
  end;
$$;

create or replace function public.handle_message_change ()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.conversations c
       set last_message_at = new.created_at,
           last_message_preview = public.message_preview(new),
           last_message_sender_email = new.sender_email
     where c.id = new.conversation_id
       and (c.last_message_at is null or c.last_message_at <= new.created_at);

    update public.conversation_participants
       set hidden = false
     where conversation_id = new.conversation_id and hidden;
  elsif tg_op = 'UPDATE' then
    update public.conversations c
       set last_message_preview = public.message_preview(new)
     where c.id = new.conversation_id
       and c.last_message_at = new.created_at;
  end if;
  return new;
end;
$$;

create trigger messages_after_change after insert or update on public.messages
  for each row execute function public.handle_message_change();

-- Chat list for the signed-in user
create or replace function public.get_conversations ()
returns table (
  id uuid,
  is_group boolean,
  title text,
  avatar_url text,
  created_at timestamptz,
  last_message_at timestamptz,
  last_message_preview text,
  last_message_sender_email text,
  pinned boolean,
  muted boolean,
  archived boolean,
  last_read_at timestamptz,
  cleared_at timestamptz,
  unread_count bigint,
  participants jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.is_group,
    c.title,
    c.avatar_url,
    c.created_at,
    c.last_message_at,
    case when me.cleared_at is not null and c.last_message_at <= me.cleared_at then null else c.last_message_preview end,
    c.last_message_sender_email::text,
    me.pinned,
    me.muted,
    me.archived,
    me.last_read_at,
    me.cleared_at,
    (
      select count(*)
      from public.messages m
      where m.conversation_id = c.id
        and m.deleted_at is null
        and m.sender_email <> me.email
        and m.created_at > coalesce(me.last_read_at, '-infinity'::timestamptz)
        and m.created_at > coalesce(me.cleared_at, '-infinity'::timestamptz)
    ) as unread_count,
    (
      select coalesce(jsonb_agg(jsonb_build_object(
        'email', p.email,
        'user_id', p.user_id,
        'role', p.role,
        'last_read_at', p.last_read_at,
        'full_name', coalesce(pr.full_name, p.display_name),
        'avatar_url', pr.avatar_url,
        'about', pr.about,
        'last_seen_at', pr.last_seen_at,
        'read_receipts', coalesce((pr.settings ->> 'readReceipts')::boolean, true)
      ) order by p.joined_at), '[]'::jsonb)
      from public.conversation_participants p
      left join public.profiles pr on pr.id = p.user_id
      where p.conversation_id = c.id
    ) as participants
  from public.conversation_participants me
  join public.conversations c on c.id = me.conversation_id
  where me.user_id = (select auth.uid())
    and not me.hidden
  order by me.pinned desc, coalesce(c.last_message_at, c.created_at) desc;
$$;

-- Full-text-ish search over the signed-in user's messages
create or replace function public.search_messages (q text, max_results int default 30)
returns table (
  id uuid,
  conversation_id uuid,
  sender_email text,
  sender_name text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.conversation_id, m.sender_email::text, m.sender_name, m.body, m.created_at
  from public.messages m
  join public.conversation_participants me
    on me.conversation_id = m.conversation_id and me.user_id = (select auth.uid())
  where length(trim(q)) >= 2
    and m.deleted_at is null
    and m.body ilike '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
    and m.created_at > coalesce(me.cleared_at, '-infinity'::timestamptz)
  order by m.created_at desc
  limit least(greatest(max_results, 1), 100);
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- Reads happen from the browser (RLS-protected); all writes go through
-- the Next.js API routes using the service role after verifying the user.
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.google_tokens enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.attachments enable row level security;

create policy "Users can read their own profile and chat partners"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_conversation_with(id));

create policy "Members can read conversations"
  on public.conversations for select to authenticated
  using (public.is_conversation_member(id));

create policy "Members can read participants"
  on public.conversation_participants for select to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Members can read messages"
  on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));

create policy "Members can read attachments"
  on public.attachments for select to authenticated
  using (public.is_conversation_member(conversation_id));

-- google_tokens: intentionally no policies (service role only)

revoke all on public.google_tokens from anon, authenticated;
revoke insert, update, delete on public.profiles, public.conversations,
  public.conversation_participants, public.messages, public.attachments from anon, authenticated;
revoke all on public.profiles, public.conversations, public.conversation_participants,
  public.messages, public.attachments from anon;

revoke execute on function public.get_conversations () from public, anon;
revoke execute on function public.search_messages (text, int) from public, anon;
grant execute on function public.get_conversations () to authenticated;
grant execute on function public.search_messages (text, int) to authenticated;
revoke execute on function public.handle_new_user () from public, anon, authenticated;
revoke execute on function public.handle_message_change () from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Storage
-- attachments/<conversation_id>/<message_id>/<file>  (private)
-- avatars/<user_id>/<file>                            (public)
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values
  ('attachments', 'attachments', false, 26214400),
  ('avatars', 'avatars', true, 5242880)
on conflict (id) do nothing;

create policy "Conversation members can read attachments"
  on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and public.is_conversation_member_text((storage.foldername(name))[1]));

-- ---------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.conversation_participants;
alter publication supabase_realtime add table public.attachments;

-- Private broadcast/presence channels: conv:<id> (typing) and presence:online
create policy "Members can receive chat broadcasts"
  on realtime.messages for select to authenticated
  using (
    realtime.topic() = 'presence:online'
    or (realtime.topic() like 'conv:%' and public.is_conversation_member_text(substr(realtime.topic(), 6)))
  );

create policy "Members can send chat broadcasts"
  on realtime.messages for insert to authenticated
  with check (
    realtime.topic() = 'presence:online'
    or (realtime.topic() like 'conv:%' and public.is_conversation_member_text(substr(realtime.topic(), 6)))
  );
