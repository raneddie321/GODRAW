"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { DEFAULT_SETTINGS, type Attachment, type ConversationSummary, type Message, type Profile } from "@/lib/types";
import { api, ApiError } from "./api";
import { useChat, type GmailStatus } from "./store";
import { conversationTitle } from "./format";
import { playIncomingSound } from "./sound";

const SYNC_INTERVAL_MS = 20_000;

export async function refreshConversations() {
  const { data, error } = await createClient().rpc("get_conversations");
  if (error) {
    console.error(error);
    return;
  }
  useChat.getState().setConversations((data ?? []) as ConversationSummary[]);
}

export async function loadMe() {
  const res = await api<{ profile: Profile; gmail: GmailStatus }>("/api/me");
  useChat.getState().setMe(res.profile);
  useChat.getState().setGmail(res.gmail);
  return res;
}

let syncing = false;
export async function runSync(manual = false) {
  if (syncing) return;
  syncing = true;
  try {
    const res = await api<{ imported: number }>("/api/sync", { method: "POST" });
    useChat.getState().setGmail({ connected: true, error: null, lastSyncedAt: new Date().toISOString() });
    if (res.imported > 0) await refreshConversations();
    if (manual) toast.success(res.imported ? `Imported ${res.imported} new message(s) from Gmail` : "Gmail is up to date");
  } catch (e) {
    if (e instanceof ApiError && (e.code === "gmail_not_connected" || e.code === "gmail_scope_missing")) {
      useChat.getState().setGmail({ connected: false, lastSyncedAt: null, error: e.message });
    } else if (e instanceof ApiError && e.code === "gmail_api_error") {
      useChat.getState().setGmail({ connected: true, lastSyncedAt: null, error: e.message });
    } else if (manual) {
      toast.error(e instanceof Error ? e.message : "Sync failed");
    }
  } finally {
    syncing = false;
  }
}

export function useChatData(activeId: string | null) {
  const activeRef = useRef(activeId);
  const { setTheme } = useTheme();

  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);

  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scheduleRefresh = useCallback(() => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => void refreshConversations(), 250);
  }, []);

  // Initial load
  useEffect(() => {
    loadMe()
      .then((res) => {
        const theme = res.profile.settings?.theme;
        if (theme) setTheme(theme);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) window.location.href = "/login";
        else toast.error(e instanceof Error ? e.message : "Could not load your profile");
      });
    void refreshConversations();
  }, [setTheme]);

  // Realtime: database changes, presence
  const me = useChat((s) => s.me);
  const meId = me?.id;
  useEffect(() => {
    if (!meId) return;
    const supabase = createClient();
    let cancelled = false;

    const notify = (m: Message) => {
      const state = useChat.getState();
      const myEmail = state.me?.email.toLowerCase();
      if (!myEmail || m.sender_email.toLowerCase() === myEmail || m.kind === "system") return;
      const conv = state.conversations.find((c) => c.id === m.conversation_id);
      const viewing = activeRef.current === m.conversation_id && !document.hidden;
      if (viewing || conv?.muted) return;
      const settings = { ...DEFAULT_SETTINGS, ...state.me?.settings };
      if (settings.sounds) playIncomingSound();
      if (settings.desktopNotifications && "Notification" in window && Notification.permission === "granted" && document.hidden) {
        const title = conv ? conversationTitle(conv, state.me) : m.sender_name || m.sender_email;
        const n = new Notification(title, {
          body: m.body || (m.kind === "image" ? "📷 Photo" : "📎 File"),
          tag: m.conversation_id,
          icon: "/icon.svg",
        });
        n.onclick = () => {
          window.focus();
          window.location.href = `/chat/${m.conversation_id}`;
        };
      }
    };

    const db = supabase
      .channel("db-changes")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as Message;
        useChat.getState().upsertMessage(m);
        scheduleRefresh();
        notify(m);
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, (payload) => {
        useChat.getState().upsertMessage(payload.new as Message);
        scheduleRefresh();
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "attachments" }, (payload) => {
        useChat.getState().addAttachment(payload.new as Attachment);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_participants" }, scheduleRefresh)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversations" }, scheduleRefresh);

    let presence: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      db.subscribe((status) => {
        if (status === "SUBSCRIBED") void refreshConversations();
      });
      presence = supabase.channel("presence:online", {
        config: { private: true, presence: { key: meId } },
      });
      presence
        .on("presence", { event: "sync" }, () => {
          useChat.getState().setOnline(Object.keys(presence!.presenceState()));
        })
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") await presence!.track({ at: Date.now() });
        });
    })();

    return () => {
      cancelled = true;
      void supabase.removeChannel(db);
      if (presence) void supabase.removeChannel(presence);
    };
  }, [meId, scheduleRefresh]);

  // Gmail sync loop
  useEffect(() => {
    if (!meId) return;
    void runSync();
    const timer = setInterval(() => {
      if (!document.hidden) void runSync();
    }, SYNC_INTERVAL_MS);
    const onVisible = () => {
      if (!document.hidden) {
        void runSync();
        void refreshConversations();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [meId]);

  // Expire typing indicators
  useEffect(() => {
    const t = setInterval(() => useChat.getState().pruneTyping(), 1000);
    return () => clearInterval(t);
  }, []);

  // Unread count in the tab title
  const totalUnread = useChat((s) => s.conversations.reduce((n, c) => n + (c.muted ? 0 : Number(c.unread_count)), 0));
  useEffect(() => {
    document.title = totalUnread ? `(${totalUnread}) ChatIT` : "ChatIT";
  }, [totalUnread]);
}
