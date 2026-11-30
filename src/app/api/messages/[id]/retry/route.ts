import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { deliverMessage } from "@/lib/server/messaging";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json, UUID_RE } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(_request: NextRequest, ctx: RouteContext<"/api/messages/[id]/retry">) {
  try {
    const { id } = await ctx.params;
    if (!UUID_RE.test(id)) throw new HttpError(400, "Invalid id");
    const user = await requireUser();
    const admin = createAdminClient();
    const { data } = await admin.from("messages").select("status, sender_id").eq("id", id).maybeSingle();
    if (!data || data.sender_id !== user.id) throw new HttpError(404, "Message not found");
    if (data.status === "sent") return json({ ok: true });
    await admin.from("messages").update({ status: "sending", error: null }).eq("id", id);
    const result = await deliverMessage(user, id);
    return json(result, { status: result.ok ? 200 : 502 });
  } catch (e) {
    return handleError(e);
  }
}
