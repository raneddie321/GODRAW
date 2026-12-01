import { requireUser } from "@/lib/server/auth";
import { syncGmail } from "@/lib/server/sync";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Pulls new Gmail messages into chats for the signed-in user. Called by the app on an interval. */
export async function POST() {
  try {
    const user = await requireUser();
    const result = await syncGmail(user);
    return json(result);
  } catch (e) {
    console.error("[sync]", e instanceof Error ? e.message : e);
    if (!(e instanceof HttpError)) {
      try {
        const user = await requireUser();
        await createAdminClient()
          .from("google_tokens")
          .update({ sync_error: e instanceof Error ? e.message.slice(0, 300) : "sync failed" })
          .eq("user_id", user.id);
      } catch {
        /* ignore */
      }
    }
    return handleError(e);
  }
}
