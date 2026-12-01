"use client";

import { toast } from "sonner";

import type { ConversationSummary, Message } from "@/lib/types";
import { api } from "./api";
import { useChat } from "./store";
import { refreshConversations } from "./use-chat-data";

type ConvPatch = {
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  read?: boolean;
  clear?: boolean;
  delete?: boolean;
  title?: string;
};

export async function updateConversation(id: string, patch: ConvPatch) {
  const store = useChat.getState();
  const local: Partial<ConversationSummary> = {};
  if (patch.pinned !== undefined) local.pinned = patch.pinned;
  if (patch.muted !== undefined) local.muted = patch.muted;
  if (patch.archived !== undefined) local.archived = patch.archived;
  if (patch.read) {
    local.unread_count = 0;
    local.last_read_at = new Date().toISOString();
  }
  if (patch.title) local.title = patch.title;
  if (patch.clear || patch.delete) {
    local.cleared_at = new Date().toISOString();
    local.last_message_preview = null;
    useChat.setState((s) => ({ messages: { ...s.messages, [id]: [] }, hasMore: { ...s.hasMore, [id]: false } }));
  }
  store.patchConversation(id, local);
  if (patch.delete) {
    useChat.setState((s) => ({ conversations: s.conversations.filter((c) => c.id !== id) }));
  }
  try {
    await api(`/api/conversations/${id}`, { method: "PATCH", json: patch });
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Could not update chat");
  } finally {
    void refreshConversations();
  }
}

let readTimer: ReturnType<typeof setTimeout> | null = null;
export function markRead(id: string) {
  const conv = useChat.getState().conversations.find((c) => c.id === id);
  if (!conv || Number(conv.unread_count) === 0) return;
  useChat.getState().patchConversation(id, { unread_count: 0 });
  if (readTimer) clearTimeout(readTimer);
  readTimer = setTimeout(() => {
    void api(`/api/conversations/${id}`, { method: "PATCH", json: { read: true } }).catch(() => undefined);
  }, 400);
}

export async function startConversation(chatitIds: string[], opts?: { title?: string; group?: boolean }) {
  const res = await api<{ id: string }>("/api/conversations", {
    method: "POST",
    json: { chatitIds, title: opts?.title, group: opts?.group },
  });
  await refreshConversations();
  return res.id;
}

export async function deleteMessageForEveryone(m: Message) {
  try {
    await api(`/api/messages/${m.id}`, { method: "DELETE" });
    useChat.getState().upsertMessage({ ...m, deleted_at: new Date().toISOString(), body: "", attachments: [] });
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Could not delete message");
  }
}
