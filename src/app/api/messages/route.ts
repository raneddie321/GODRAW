import { type NextRequest } from "next/server";

import { requireMembership, requireUser } from "@/lib/server/auth";
import { createAndSendMessage, type AttachmentInput } from "@/lib/server/messaging";
import { handleError, HttpError, json, UUID_RE } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as {
      conversationId: string;
      messageId: string;
      body?: string;
      replyToId?: string | null;
      attachments?: AttachmentInput[];
    };
    if (!UUID_RE.test(body.conversationId) || !UUID_RE.test(body.messageId)) throw new HttpError(400, "Invalid ids");
    if (body.replyToId && !UUID_RE.test(body.replyToId)) body.replyToId = null;
    await requireMembership(body.conversationId, user.id);

    const result = await createAndSendMessage(user, {
      conversationId: body.conversationId,
      messageId: body.messageId,
      body: String(body.body ?? ""),
      replyToId: body.replyToId,
      attachments: (body.attachments ?? []).map((a) => ({
        path: String(a.path),
        name: String(a.name),
        type: String(a.type || "application/octet-stream"),
        size: Number(a.size) || 0,
      })),
    });
    return json(result, { status: result.delivered ? 200 : 502 });
  } catch (e) {
    return handleError(e);
  }
}
