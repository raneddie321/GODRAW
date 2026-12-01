import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getGmailAccessToken } from "@/lib/server/google";
import { ensureLabel, getMessage, headerValue, modifyMessage, sendRawMessage } from "@/lib/server/gmail";
import { buildMime, type OutgoingAttachment } from "@/lib/server/mime";
import { HttpError } from "@/lib/server/http";
import { GMAIL_LABEL_NAME, MAX_ATTACHMENT_BYTES, MAX_FILES_PER_MESSAGE, MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { siteUrl } from "@/lib/env";
import type { SessionUser } from "@/lib/server/auth";

export type AttachmentInput = { path: string; name: string; type: string; size: number };

export function safeFileName(name: string) {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\- ()]+/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .slice(-120);
  return cleaned || "file";
}

export function messageKind(mimeTypes: string[]): "text" | "image" | "file" | "audio" {
  if (!mimeTypes.length) return "text";
  if (mimeTypes.every((t) => t.startsWith("image/"))) return "image";
  if (mimeTypes.length === 1 && mimeTypes[0].startsWith("audio/")) return "audio";
  return "file";
}

export function rfcMessageIdFor(messageId: string) {
  return `<${messageId}@godraw.mail>`;
}

/** Returns the label id of the user's "ChatIT" Gmail label, creating it once. */
export async function getAppLabelId(userId: string, token: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("google_tokens").select("gmail_label_id").eq("user_id", userId).maybeSingle();
  if (data?.gmail_label_id) return data.gmail_label_id as string;
  const id = await ensureLabel(token, GMAIL_LABEL_NAME);
  await admin.from("google_tokens").update({ gmail_label_id: id }).eq("user_id", userId);
  return id;
}

/** Creates the message row (idempotent on id) and then delivers it through the sender's Gmail. */
export async function createAndSendMessage(
  user: SessionUser,
  input: { conversationId: string; messageId: string; body: string; replyToId?: string | null; attachments: AttachmentInput[] },
) {
  const admin = createAdminClient();
  const body = input.body.trim();
  if (body.length > MAX_MESSAGE_LENGTH) throw new HttpError(400, "Message is too long");
  if (!body && input.attachments.length === 0) throw new HttpError(400, "Message is empty");
  if (input.attachments.length > MAX_FILES_PER_MESSAGE) throw new HttpError(400, `Up to ${MAX_FILES_PER_MESSAGE} files per message`);
  const total = input.attachments.reduce((s, a) => s + (a.size || 0), 0);
  if (total > MAX_ATTACHMENT_BYTES) throw new HttpError(400, "Attachments exceed 20 MB");
  const prefix = `${input.conversationId}/${input.messageId}/`;
  if (input.attachments.some((a) => !a.path.startsWith(prefix) || a.path.includes(".."))) {
    throw new HttpError(400, "Invalid attachment path");
  }

  const { data: existing } = await admin.from("messages").select("*").eq("id", input.messageId).maybeSingle();
  if (existing) {
    if (existing.sender_id !== user.id) throw new HttpError(409, "Message id conflict");
    return { message: existing, delivered: existing.status === "sent" };
  }

  const { data: me } = await admin.from("profiles").select("full_name").eq("id", user.id).single();

  if (input.replyToId) {
    const { data: replyTo } = await admin
      .from("messages")
      .select("id")
      .eq("id", input.replyToId)
      .eq("conversation_id", input.conversationId)
      .maybeSingle();
    if (!replyTo) input.replyToId = null;
  }

  const { data: message, error } = await admin
    .from("messages")
    .insert({
      id: input.messageId,
      conversation_id: input.conversationId,
      sender_id: user.id,
      sender_email: user.email,
      sender_name: me?.full_name ?? null,
      body,
      kind: messageKind(input.attachments.map((a) => a.type)),
      source: "app",
      status: "sending",
      reply_to_id: input.replyToId ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;

  if (input.attachments.length) {
    const { error: attError } = await admin.from("attachments").insert(
      input.attachments.map((a) => ({
        message_id: input.messageId,
        conversation_id: input.conversationId,
        file_name: a.name.slice(0, 200),
        mime_type: a.type || "application/octet-stream",
        size_bytes: a.size,
        storage_path: a.path,
      })),
    );
    if (attError) throw attError;
  }

  await admin
    .from("conversation_participants")
    .update({ last_read_at: message.created_at, hidden: false })
    .eq("conversation_id", input.conversationId)
    .eq("user_id", user.id);

  const delivered = await deliverMessage(user, input.messageId);
  return { message: delivered.message, delivered: delivered.ok };
}

/** Sends an existing message row through Gmail. Used for first send and for retries. */
export async function deliverMessage(user: SessionUser, messageId: string) {
  const admin = createAdminClient();
  const { data: message } = await admin.from("messages").select("*").eq("id", messageId).single();
  if (!message || message.sender_id !== user.id) throw new HttpError(404, "Message not found");

  try {
    const [{ data: conversation }, { data: participants }, { data: attachments }, { data: me }, { data: history }] =
      await Promise.all([
        admin.from("conversations").select("id, email_subject").eq("id", message.conversation_id).single(),
        admin
          .from("conversation_participants")
          .select("email, user_id, gmail_thread_id")
          .eq("conversation_id", message.conversation_id),
        admin.from("attachments").select("*").eq("message_id", messageId),
        admin.from("profiles").select("full_name").eq("id", user.id).single(),
        admin
          .from("messages")
          .select("rfc_message_id")
          .eq("conversation_id", message.conversation_id)
          .not("rfc_message_id", "is", null)
          .lt("created_at", message.created_at)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);

    if (!conversation || !participants) throw new HttpError(404, "Conversation not found");
    const recipients = participants.map((p) => String(p.email)).filter((e) => e !== user.email);
    if (!recipients.length) throw new HttpError(400, "This conversation has no other participants");
    const mine = participants.find((p) => p.user_id === user.id);

    const files: OutgoingAttachment[] = [];
    for (const a of attachments ?? []) {
      const { data: blob, error } = await admin.storage.from("attachments").download(a.storage_path);
      if (error || !blob) throw new Error(`Could not read attachment ${a.file_name}`);
      files.push({ filename: a.file_name, contentType: a.mime_type, content: Buffer.from(await blob.arrayBuffer()) });
    }

    const refs = (history ?? []).map((h) => h.rfc_message_id as string).reverse();
    const token = await getGmailAccessToken(user.id);
    const rfcId = rfcMessageIdFor(messageId);
    const raw = await buildMime({
      from: { name: me?.full_name || user.email, address: user.email },
      to: recipients,
      subject: conversation.email_subject,
      body: message.body || (message.kind === "audio" ? "🎤 Voice message (attached)" : ""),
      conversationId: message.conversation_id,
      messageId,
      messageIdHeader: rfcId,
      inReplyTo: refs.at(-1) ?? null,
      references: refs,
      attachments: files,
      chatUrl: `${siteUrl()}/chat/${message.conversation_id}`,
    });

    const sent = await sendRawMessage(token, raw, mine?.gmail_thread_id);

    // Gmail normally keeps our Message-ID, but read it back to be sure replies thread correctly.
    let finalRfc = rfcId;
    try {
      const meta = await getMessage(token, sent.id, "metadata", ["Message-ID"]);
      finalRfc = headerValue(meta.payload?.headers, "Message-ID") ?? rfcId;
    } catch {
      /* keep ours */
    }

    const { data: updated } = await admin
      .from("messages")
      .update({ status: "sent", error: null, gmail_message_id: sent.id, rfc_message_id: finalRfc })
      .eq("id", messageId)
      .select("*")
      .single();

    await admin
      .from("conversation_participants")
      .update({ gmail_thread_id: sent.threadId })
      .eq("conversation_id", message.conversation_id)
      .eq("user_id", user.id);

    // Best effort: tag the sent mail with the ChatIT label.
    try {
      const labelId = await getAppLabelId(user.id, token);
      await modifyMessage(token, sent.id, [labelId], []);
    } catch {
      /* non-fatal */
    }

    return { ok: true as const, message: updated ?? message };
  } catch (e) {
    const reason = e instanceof Error ? e.message : "Failed to send";
    const { data: failed } = await admin
      .from("messages")
      .update({ status: "failed", error: reason.slice(0, 500) })
      .eq("id", messageId)
      .select("*")
      .single();
    if (e instanceof HttpError && e.code === "gmail_not_connected") throw e;
    return { ok: false as const, message: failed ?? message, error: reason };
  }
}
