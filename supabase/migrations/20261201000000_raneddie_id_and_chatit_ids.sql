-- ChatIT accounts are created from a RanEddie ID (Clerk) sign-in, get a 7-character
-- ChatIT ID, go through a short setup, then connect a mail provider (Gmail).

create or replace function public.generate_chatit_id ()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    candidate := '';
    for i in 1..7 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where chatit_id = candidate);
  end loop;
  return candidate;
end;
$$;

alter table public.profiles
  add column chatit_id text unique,
  add column clerk_user_id text unique,
  add column onboarded_at timestamptz,
  add column mail_provider text check (mail_provider in ('gmail', 'outlook', 'yahoo'));

update public.profiles set chatit_id = public.generate_chatit_id() where chatit_id is null;
alter table public.profiles alter column chatit_id set default public.generate_chatit_id();
alter table public.profiles alter column chatit_id set not null;
alter table public.profiles add constraint profiles_chatit_id_format check (chatit_id ~ '^[A-Z0-9]{7}$');

alter table public.profiles alter column about set default 'Hey there! I am using ChatIT.';

revoke execute on function public.generate_chatit_id () from public, anon, authenticated;

-- Chat list now also returns each participant's ChatIT ID.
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
language sql stable security definer set search_path = ''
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
        'chatit_id', pr.chatit_id,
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

revoke execute on function public.get_conversations () from public, anon;
grant execute on function public.get_conversations () to authenticated;
