-- Helper functions used by RLS policies: only signed-in users need them.
revoke execute on function public.is_conversation_member (uuid) from public, anon;
revoke execute on function public.is_conversation_member_text (text) from public, anon;
revoke execute on function public.shares_conversation_with (uuid) from public, anon;
grant execute on function public.is_conversation_member (uuid) to authenticated;
grant execute on function public.is_conversation_member_text (text) to authenticated;
grant execute on function public.shares_conversation_with (uuid) to authenticated;
