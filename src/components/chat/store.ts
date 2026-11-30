"use client";

import { create } from "zustand";

import type { Attachment, ConversationSummary, Message, Profile } from "@/lib/types";

export type GmailStatus = { connected: boolean; lastSyncedAt: string | null; error: string | null };
export type Panel = null | "profile" | "settings" | "new-chat" | "new-group" | "archived";

type TypingEntry = { email: string; name: string; until: number };

type ChatState = {
  me: Profile | null;
  gmail: GmailStatus | null;
  conversations: ConversationSummary[];
  conversationsLoaded: boolean;
  messages: Record<string, Message[]>;
  hasMore: Record<string, boolean>;
  typing: Record<string, TypingEntry[]>;
  online: Record<string, true>;
  panel: Panel;
  infoOpen: boolean;
  replyTo: Record<string, Message | null>;
  focus: { conversationId: string; messageId: string } | null;

  setMe: (me: Profile | null) => void;
  setGmail: (g: GmailStatus | null) => void;
  setConversations: (c: ConversationSummary[]) => void;
  patchConversation: (id: string, patch: Partial<ConversationSummary>) => void;
  setMessages: (conversationId: string, list: Message[], hasMore: boolean) => void;
  prependMessages: (conversationId: string, list: Message[], hasMore: boolean) => void;
  upsertMessage: (m: Message) => void;
  addAttachment: (a: Attachment) => void;
  setTyping: (conversationId: string, entry: TypingEntry) => void;
  pruneTyping: () => void;
  setOnline: (ids: string[]) => void;
  setPanel: (p: Panel) => void;
  setInfoOpen: (open: boolean) => void;
  setReplyTo: (conversationId: string, m: Message | null) => void;
};

function sortByTime(list: Message[]) {
  return [...list].sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export const useChat = create<ChatState>((set) => ({
  me: null,
  gmail: null,
  conversations: [],
  conversationsLoaded: false,
  messages: {},
  hasMore: {},
  typing: {},
  online: {},
  panel: null,
  infoOpen: false,
  replyTo: {},
  focus: null,

  setMe: (me) => set({ me }),
  setGmail: (gmail) => set({ gmail }),
  setConversations: (conversations) => set({ conversations, conversationsLoaded: true }),
  patchConversation: (id, patch) =>
    set((s) => ({ conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
  setMessages: (conversationId, list, hasMore) =>
    set((s) => {
      // Keep optimistic messages that the server hasn't returned yet.
      const pending = (s.messages[conversationId] ?? []).filter(
        (m) => m.status !== "sent" && !list.some((l) => l.id === m.id),
      );
      return {
        messages: { ...s.messages, [conversationId]: sortByTime([...list, ...pending]) },
        hasMore: { ...s.hasMore, [conversationId]: hasMore },
      };
    }),
  prependMessages: (conversationId, list, hasMore) =>
    set((s) => {
      const existing = s.messages[conversationId] ?? [];
      const ids = new Set(existing.map((m) => m.id));
      return {
        messages: { ...s.messages, [conversationId]: sortByTime([...list.filter((m) => !ids.has(m.id)), ...existing]) },
        hasMore: { ...s.hasMore, [conversationId]: hasMore },
      };
    }),
  upsertMessage: (m) =>
    set((s) => {
      const list = s.messages[m.conversation_id];
      if (!list) return {};
      const idx = list.findIndex((x) => x.id === m.id);
      if (idx === -1) return { messages: { ...s.messages, [m.conversation_id]: sortByTime([...list, m]) } };
      const prev = list[idx];
      const merged: Message = {
        ...prev,
        ...m,
        attachments: m.attachments?.length ? m.attachments : prev.attachments,
        localFiles: m.attachments?.length ? undefined : prev.localFiles,
      };
      const next = [...list];
      next[idx] = merged;
      return { messages: { ...s.messages, [m.conversation_id]: next } };
    }),
  addAttachment: (a) =>
    set((s) => {
      const list = s.messages[a.conversation_id];
      if (!list) return {};
      return {
        messages: {
          ...s.messages,
          [a.conversation_id]: list.map((m) => {
            if (m.id !== a.message_id) return m;
            const atts = m.attachments ?? [];
            if (atts.some((x) => x.id === a.id)) return m;
            return { ...m, attachments: [...atts, a] };
          }),
        },
      };
    }),
  setTyping: (conversationId, entry) =>
    set((s) => {
      const list = (s.typing[conversationId] ?? []).filter((t) => t.email !== entry.email);
      return { typing: { ...s.typing, [conversationId]: [...list, entry] } };
    }),
  pruneTyping: () =>
    set((s) => {
      const now = Date.now();
      let changed = false;
      const typing: Record<string, TypingEntry[]> = {};
      for (const [k, v] of Object.entries(s.typing)) {
        const kept = v.filter((t) => t.until > now);
        if (kept.length !== v.length) changed = true;
        typing[k] = kept;
      }
      return changed ? { typing } : {};
    }),
  setOnline: (ids) => set({ online: Object.fromEntries(ids.map((id) => [id, true as const])) }),
  setPanel: (panel) => set({ panel }),
  setInfoOpen: (infoOpen) => set({ infoOpen }),
  setReplyTo: (conversationId, m) => set((s) => ({ replyTo: { ...s.replyTo, [conversationId]: m } })),
}));

export function removeMessage(conversationId: string, id: string) {
  useChat.setState((s) => ({
    messages: { ...s.messages, [conversationId]: (s.messages[conversationId] ?? []).filter((m) => m.id !== id) },
  }));
}

export function setFocusMessage(focus: { conversationId: string; messageId: string } | null) {
  useChat.setState({ focus });
}
