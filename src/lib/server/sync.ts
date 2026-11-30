import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getGmailAccessToken, getTokenRow } from "@/lib/server/google";
import {
  GmailApiError,
  getAttachment,
  getMessage,
  getProfile,
  headerValue,
  listHistory,
  listMessages,
  modifyMessage,
} from "@/lib/server/gmail";
import { parseAddress, parseAddressList, parseGmailMessage } from "@/lib/server/email-parse";
import { getAppLabelId, messageKind, safeFileName } from "@/lib/server/messaging";
import { MAX_ATTACHMENT_BYTES } from "@/lib/constants";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/types";
import type { SessionUser } from "@/lib/server/auth";

const METADATA_HEADERS = [
  "From",
  "To",
  "Cc",
  "Subject",
  "Message-ID",
  "In-Reply-To",
  "References",
  "X-GoDraw-Conversation",
  "X-GoDraw-Message-Id",
];
const MAX_IDS_PER_SYNC = 150;

type Context = {
  user: SessionUser;
  token: string;
  conversationIds: Set<string>;
  directByEmail: Map<string, string>; // counterpart email -> direct conversation id
  archive: boolean;
  labelId: string | null;
};

export type SyncResult = { imported: number; scanned: number; reset?: boolean };

/**
 * Pulls new Gmail messages for the signed-in user and turns the ones that belong
 * to a chat (GoDraw emails, replies to them, or mail exchanged with a 1:1 contact)
 * into chat messages.
 */
export async function syncGmail(user: SessionUser): Promise<SyncResult> {
  const admin = createAdminClient();
  const token = await getGmailAccessToken(user.id);
  const row = await getTokenRow(user.id);

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    admin.from("profiles").select("settings").eq("id", user.id).single(),
    admin.from("conversation_participants").select("conversation_id").eq("user_id", user.id),
  ]);
  const conversationIds = new Set((memberships ?? []).map((m) => m.conversation_id as string));

  const directByEmail = new Map<string, string>();
  if (conversationIds.size) {
    const { data: direct } = await admin
      .from("conversations")
      .select("id, conversation_participants(email)")
      .in("id", [...conversationIds])
      .eq("is_group", false);
    for (const c of direct ?? []) {
      const others = (c.conversation_participants as { email: string }[]).map((p) => String(p.email).toLowerCase());
      const other = others.find((e) => e !== user.email);
      if (other) directByEmail.set(other, c.id);
    }
  }

  const settings = { ...DEFAULT_SETTINGS, ...((profile?.settings ?? {}) as UserSettings) };
  let labelId: string | null = null;
  try {
    labelId = await getAppLabelId(user.id, token);
  } catch {
    labelId = null;
  }

  const ctx: Context = { user, token, conversationIds, directByEmail, archive: settings.archiveChatEmails, labelId };

  let ids: string[] = [];
  let newHistoryId: string | null = row?.gmail_history_id ?? null;
  let reset = false;

  if (!row?.gmail_history_id) {
    // First sync: remember where Gmail is now and backfill recent mail with existing contacts.
    const gProfile = await getProfile(token);
    newHistoryId = gProfile.historyId;
    const contacts = [...directByEmail.keys()].slice(0, 20);
    if (contacts.length) {
      const q = `newer_than:14d {${contacts.map((e) => `from:${e} to:${e}`).join(" ")}}`;
      const res = await listMessages(token, q, 40);
      ids = (res.messages ?? []).map((m) => m.id);
    }
  } else {
    try {
      let pageToken: string | undefined;
      const seen = new Set<string>();
      for (let page = 0; page < 5; page++) {
        const res = await listHistory(token, row.gmail_history_id, pageToken);
        newHistoryId = res.historyId ?? newHistoryId;
        for (const h of res.history ?? []) {
          for (const added of h.messagesAdded ?? []) {
            const labels = added.message.labelIds ?? [];
            if (labels.includes("DRAFT") || labels.includes("SPAM") || labels.includes("TRASH")) continue;
            if (!seen.has(added.message.id)) {
              seen.add(added.message.id);
              ids.push(added.message.id);
            }
          }
        }
        if (!res.nextPageToken) break;
        pageToken = res.nextPageToken;
      }
    } catch (e) {
      if (e instanceof GmailApiError && e.status === 404) {
        // History id too old: start over from the current mailbox position.
        newHistoryId = (await getProfile(token)).historyId;
        reset = true;
        ids = [];
      } else {
        throw e;
      }
    }
  }

  let imported = 0;
  const batch = ids.slice(0, MAX_IDS_PER_SYNC);
  for (const id of batch) {
    try {
      if (await processMessage(ctx, id)) imported++;
    } catch (e) {
      console.error(`sync: failed to process ${id}`, e);
    }
  }

  // If there were more messages than we could handle this round, keep the old
  // cursor so the next sync picks the rest up (already-imported ones dedupe).
  const advance = ids.length <= MAX_IDS_PER_SYNC;
  await admin
    .from("google_tokens")
    .update({
      gmail_history_id: advance ? newHistoryId : row?.gmail_history_id ?? newHistoryId,
      last_synced_at: new Date().toISOString(),
      sync_error: null,
    })
    .eq("user_id", user.id);
  await admin.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", user.id);

  return { imported, scanned: batch.length, reset };
}

async function tidyInGmail(ctx: Context, gmailId: string, labelIds: string[]) {
  try {
    const add = ctx.labelId && !labelIds.includes(ctx.labelId) ? [ctx.labelId] : [];
    const remove = ctx.archive && labelIds.includes("INBOX") ? ["INBOX"] : [];
    if (add.length || remove.length) await modifyMessage(ctx.token, gmailId, add, remove);
  } catch {
    /* non-fatal */
  }
}

async function resolveConversation(
  ctx: Context,
  meta: { from: string | null; to: string[]; cc: string[]; appConversationId: string | null; refs: string[] },
): Promise<string | null> {
  const admin = createAdminClient();
  if (meta.appConversationId && ctx.conversationIds.has(meta.appConversationId)) return meta.appConversationId;

  if (meta.refs.length) {
    const { data } = await admin
      .from("messages")
      .select("conversation_id")
      .in("rfc_message_id", meta.refs.slice(-20))
      .limit(5);
    const hit = data?.find((d) => ctx.conversationIds.has(d.conversation_id as string));
    if (hit) return hit.conversation_id as string;
  }

  const fromMe = meta.from === ctx.user.email;
  if (fromMe) {
    const recipients = [...new Set([...meta.to, ...meta.cc])].filter((e) => e !== ctx.user.email);
    if (recipients.length === 1) return ctx.directByEmail.get(recipients[0]) ?? null;
    return null;
  }
  if (meta.from) return ctx.directByEmail.get(meta.from) ?? null;
  return null;
}

async function processMessage(ctx: Context, gmailId: string): Promise<boolean> {
  const admin = createAdminClient();
  const meta = await getMessage(ctx.token, gmailId, "metadata", METADATA_HEADERS);
  const labels = meta.labelIds ?? [];
  if (labels.includes("DRAFT") || labels.includes("SPAM") || labels.includes("TRASH")) return false;

  const headers = meta.payload?.headers;
  const appMessageId = headerValue(headers, "X-GoDraw-Message-Id");
  const appConversationId = headerValue(headers, "X-GoDraw-Conversation");

  if (appMessageId) {
    const { data: known } = await admin.from("messages").select("id").eq("id", appMessageId).maybeSingle();
    if (known) {
      await tidyInGmail(ctx, gmailId, labels);
      return false;
    }
  }

  const rfc = headerValue(headers, "Message-ID");
  if (rfc) {
    const { data: dup } = await admin.from("messages").select("id").eq("rfc_message_id", rfc).maybeSingle();
    if (dup) {
      await tidyInGmail(ctx, gmailId, labels);
      return false;
    }
  }

  const refs = [
    ...((headerValue(headers, "References") ?? "").match(/<[^>]+>/g) ?? []),
    ...((headerValue(headers, "In-Reply-To") ?? "").match(/<[^>]+>/g) ?? []),
  ];
  const conversationId = await resolveConversation(ctx, {
    from: parseAddress(headerValue(headers, "From"))?.email ?? null,
    to: parseAddressList(headerValue(headers, "To")),
    cc: parseAddressList(headerValue(headers, "Cc")),
    appConversationId,
    refs,
  });
  if (!conversationId) return false;

  const full = parseGmailMessage(await getMessage(ctx.token, gmailId, "full"));
  if (!full.from) return false;
  const attachments = full.attachments.filter((a) => a.attachmentId || a.data);
  if (!full.text && attachments.length === 0) return false;

  const { data: senderProfile } = await admin
    .from("profiles")
    .select("id, full_name")
    .eq("email", full.from.email)
    .maybeSingle();

  const messageId = appMessageId && /^[0-9a-f-]{36}$/i.test(appMessageId) ? appMessageId : crypto.randomUUID();

  // Download attachments (bounded) before inserting so the message appears complete.
  const stored: { name: string; type: string; size: number; path: string }[] = [];
  let total = 0;
  for (const a of attachments) {
    if (total + a.size > MAX_ATTACHMENT_BYTES) break;
    const content = a.data ? Buffer.from(a.data, "base64url") : await getAttachment(ctx.token, gmailId, a.attachmentId!);
    total += content.length;
    const path = `${conversationId}/${messageId}/${Date.now()}-${safeFileName(a.filename)}`;
    const { error } = await admin.storage.from("attachments").upload(path, content, {
      contentType: a.mimeType,
      upsert: false,
    });
    if (!error) stored.push({ name: a.filename, type: a.mimeType, size: content.length, path });
  }

  const { data: inserted, error } = await admin
    .from("messages")
    .upsert(
      {
        id: messageId,
        conversation_id: conversationId,
        sender_id: senderProfile?.id ?? null,
        sender_email: full.from.email,
        sender_name: senderProfile?.full_name ?? full.from.name,
        body: full.text,
        kind: messageKind(stored.map((s) => s.type)),
        source: appMessageId ? "app" : "email",
        status: "sent",
        rfc_message_id: full.messageIdHeader ?? `<gmail-${gmailId}@godraw.mail>`,
        gmail_message_id: gmailId,
        created_at: full.date.toISOString(),
      },
      { onConflict: "rfc_message_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw error;

  if (!inserted?.length) {
    // Someone else imported it first; drop our copies of the files.
    if (stored.length) await admin.storage.from("attachments").remove(stored.map((s) => s.path));
    await tidyInGmail(ctx, gmailId, labels);
    return false;
  }

  if (stored.length) {
    await admin.from("attachments").insert(
      stored.map((s) => ({
        message_id: messageId,
        conversation_id: conversationId,
        file_name: s.name,
        mime_type: s.type,
        size_bytes: s.size,
        storage_path: s.path,
      })),
    );
  }

  if (full.from.email === ctx.user.email) {
    await admin
      .from("conversation_participants")
      .update({ gmail_thread_id: full.threadId })
      .eq("conversation_id", conversationId)
      .eq("user_id", ctx.user.id);
  }

  await tidyInGmail(ctx, gmailId, labels);
  return true;
}
