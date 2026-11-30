import { type NextRequest } from "next/server";

import { requireMembership, requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json, UUID_RE } from "@/lib/server/http";

export const dynamic = "force-dynamic";

type Patch = {
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  read?: boolean;
  clear?: boolean;
  delete?: boolean;
  title?: string;
};

export async function PATCH(request: NextRequest, ctx: RouteContext<"/api/conversations/[id]">) {
  try {
    const { id } = await ctx.params;
    if (!UUID_RE.test(id)) throw new HttpError(400, "Invalid conversation id");
    const user = await requireUser();
    const membership = await requireMembership(id, user.id);
    const body = (await request.json()) as Patch;
    const admin = createAdminClient();
    const now = new Date().toISOString();

    const update: Record<string, unknown> = {};
    if (typeof body.pinned === "boolean") update.pinned = body.pinned;
    if (typeof body.muted === "boolean") update.muted = body.muted;
    if (typeof body.archived === "boolean") update.archived = body.archived;
    if (body.read) update.last_read_at = now;
    if (body.clear) update.cleared_at = now;
    if (body.delete) Object.assign(update, { cleared_at: now, hidden: true, pinned: false, archived: false });

    if (Object.keys(update).length) {
      const { error } = await admin
        .from("conversation_participants")
        .update(update)
        .eq("conversation_id", id)
        .eq("user_id", user.id);
      if (error) throw error;
    }

    if (body.title !== undefined) {
      const title = body.title.trim();
      if (!title || title.length > 60) throw new HttpError(400, "Group name must be 1–60 characters");
      const { data: conv } = await admin.from("conversations").select("is_group").eq("id", id).single();
      if (!conv?.is_group) throw new HttpError(400, "Only groups can be renamed");
      if (membership.role !== "admin") throw new HttpError(403, "Only group admins can rename the group");
      await admin.from("conversations").update({ title }).eq("id", id);
    }

    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
