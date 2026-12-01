import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getGmailAccessToken } from "@/lib/server/google";
import type { SessionUser } from "@/lib/server/auth";

export type SyncResult = { imported: number; scanned: number };

/**
 * ChatIT only has permission to send mail (gmail.send), so it never reads the mailbox.
 * This heartbeat checks that the Gmail connection still works and updates "last seen".
 */
export async function syncGmail(user: SessionUser): Promise<SyncResult> {
  await getGmailAccessToken(user.id);
  const admin = createAdminClient();
  const now = new Date().toISOString();
  await admin.from("google_tokens").update({ last_synced_at: now, sync_error: null }).eq("user_id", user.id);
  await admin.from("profiles").update({ last_seen_at: now }).eq("id", user.id);
  return { imported: 0, scanned: 0 };
}
