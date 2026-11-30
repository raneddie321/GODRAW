import { type NextRequest } from "next/server";

import { requireMembership, requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json, UUID_RE } from "@/lib/server/http";
import { safeFileName } from "@/lib/server/messaging";
import { MAX_ATTACHMENT_BYTES, MAX_FILES_PER_MESSAGE } from "@/lib/constants";

export const dynamic = "force-dynamic";

/**
 * Issues one-time signed upload URLs so the browser uploads files straight to
 * Supabase Storage (avoids the 4.5 MB serverless request body limit).
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as {
      conversationId: string;
      messageId: string;
      files: { name: string; size: number; type: string }[];
    };
    if (!UUID_RE.test(body.conversationId) || !UUID_RE.test(body.messageId)) throw new HttpError(400, "Invalid ids");
    await requireMembership(body.conversationId, user.id);

    const files = body.files ?? [];
    if (!files.length) throw new HttpError(400, "No files");
    if (files.length > MAX_FILES_PER_MESSAGE) throw new HttpError(400, `Up to ${MAX_FILES_PER_MESSAGE} files per message`);
    const total = files.reduce((s, f) => s + Number(f.size || 0), 0);
    if (total > MAX_ATTACHMENT_BYTES) throw new HttpError(400, "Attachments are limited to 20 MB per message");

    const admin = createAdminClient();
    const uploads = [];
    for (const [i, f] of files.entries()) {
      const path = `${body.conversationId}/${body.messageId}/${i}-${safeFileName(f.name)}`;
      const { data, error } = await admin.storage.from("attachments").createSignedUploadUrl(path);
      if (error) throw error;
      uploads.push({ path, token: data.token, name: f.name, size: f.size, type: f.type || "application/octet-stream" });
    }
    return json({ uploads });
  } catch (e) {
    return handleError(e);
  }
}
