import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { HttpError } from "@/lib/server/http";

export type SessionUser = { id: string; email: string };

/** Verifies the Supabase session cookie and returns the user (throws 401). */
export async function requireUser(): Promise<SessionUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) throw new HttpError(401, "Not signed in", "unauthorized");
  return { id: data.user.id, email: data.user.email.toLowerCase() };
}

/** Throws 403 unless the user participates in the conversation. */
export async function requireMembership(conversationId: string, userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("conversation_participants")
    .select("conversation_id, email, role, gmail_thread_id")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(403, "You are not a member of this conversation", "forbidden");
  return data as { conversation_id: string; email: string; role: string; gmail_thread_id: string | null };
}
