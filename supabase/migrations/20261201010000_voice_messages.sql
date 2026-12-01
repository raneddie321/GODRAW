-- Voice messages: a new message kind with its own chat-list preview.
alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check check (kind in ('text', 'image', 'file', 'audio', 'system'));

create or replace function public.message_preview (m public.messages)
returns text language sql immutable set search_path = ''
as $$
  select case
    when m.deleted_at is not null then '🚫 This message was deleted'
    when coalesce(m.body, '') <> '' then left(regexp_replace(m.body, '\s+', ' ', 'g'), 160)
    when m.kind = 'image' then '📷 Photo'
    when m.kind = 'audio' then '🎤 Voice message'
    when m.kind = 'file' then '📎 File'
    else ''
  end;
$$;
