import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json, UUID_RE } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** "Delete for everyone": hides the message in the app (an already-delivered email cannot be recalled). */
export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/messages/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!UUID_RE.test(id)) throw new HttpError(400, "Invalid id");
    const user = await requireUser();
    const admin = createAdminClient();
    const { data: message } = await admin.from("messages").select("id, sender_id").eq("id", id).maybeSingle();
    if (!message || message.sender_id !== user.id) throw new HttpError(404, "Message not found");

    const { data: files } = await admin.from("attachments").select("storage_path").eq("message_id", id);
    if (files?.length) {
      await admin.storage.from("attachments").remove(files.map((f) => f.storage_path as string));
      await admin.from("attachments").delete().eq("message_id", id);
    }
    const { error } = await admin
      .from("messages")
      .update({ deleted_at: new Date().toISOString(), body: "" })
      .eq("id", id);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
