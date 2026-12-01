"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  BellOff,
  ChevronsDown,
  Download,
  EllipsisVertical,
  Eraser,
  Info,
  Loader2,
  Lock,
  Pin,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_SETTINGS, type ConversationSummary, type Message } from "@/lib/types";
import { useChat, removeMessage, setFocusMessage } from "./store";
import { UserAvatar } from "./user-avatar";
import {
  colorFor,
  conversationAvatar,
  conversationTitle,
  daySeparator,
  lastSeen,
  otherParticipants,
  participantName,
} from "./format";
import { MessageBubble } from "./message-bubble";
import { Composer, type ComposerHandle } from "./composer";
import { deleteMessageForEveryone, markRead, updateConversation } from "./actions";
import { api, ApiError } from "./api";
import { ConfirmDialog } from "./confirm-dialog";
import { getSignedUrl } from "./signed-url";
import type { TickState } from "./ticks";

const PAGE = 50;

async function fetchMessages(conversationId: string, before?: string, after?: string | null) {
  let q = createClient()
    .from("messages")
    .select("*, attachments(*)")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(PAGE);
  if (before) q = q.lt("created_at", before);
  if (after) q = q.gt("created_at", after);
  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as Message[]).reverse();
}

export function ChatView({ id }: { id: string }) {
  const conversation = useChat((s) => s.conversations.find((c) => c.id === id) ?? null);
  const loaded = useChat((s) => s.conversationsLoaded);
  const me = useChat((s) => s.me);

  if (!loaded || !me) {
    return (
      <div className="chat-wallpaper flex flex-1 items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }
  if (!conversation) {
    return (
      <div className="chat-wallpaper flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <p className="text-muted-foreground">This chat doesn&apos;t exist or you don&apos;t have access to it.</p>
        <Button asChild variant="outline">
          <Link href="/chat">Back to chats</Link>
        </Button>
      </div>
    );
  }
  return <ConversationPane key={id} c={conversation} />;
}

function ConversationPane({ c }: { c: ConversationSummary }) {
  const me = useChat((s) => s.me)!;
  const gmail = useChat((s) => s.gmail);
  const messages = useChat((s) => s.messages[c.id]);
  const hasMore = useChat((s) => s.hasMore[c.id] ?? false);
  const typing = useChat((s) => s.typing[c.id]);
  const online = useChat((s) => s.online);
  const focus = useChat((s) => s.focus);
  const setInfoOpen = useChat((s) => s.setInfoOpen);
  const setReplyTo = useChat((s) => s.setReplyTo);
  const router = useRouter();

  const scrollRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<ComposerHandle>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [atBottom, setAtBottom] = useState(true);
  const [newBelow, setNewBelow] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<{ url?: string; path?: string; name: string } | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "clear" | "delete">(null);
  const [toDeleteMsg, setToDeleteMsg] = useState<Message | null>(null);
  const [firstUnreadAt] = useState(() => (Number(c.unread_count) > 0 ? c.last_read_at ?? "0" : null));
  const [unreadAtOpen] = useState(() => Number(c.unread_count));

  const myEmail = me.email.toLowerCase();
  const others = otherParticipants(c, me);
  const direct = !c.is_group ? others[0] : undefined;
  const title = conversationTitle(c, me);
  const settings = { ...DEFAULT_SETTINGS, ...me.settings };

  // Initial load (always refetch to catch anything missed while away)
  useEffect(() => {
    let alive = true;
    fetchMessages(c.id, undefined, c.cleared_at)
      .then((list) => alive && useChat.getState().setMessages(c.id, list, list.length === PAGE))
      .catch((e) => toast.error(e.message ?? "Could not load messages"));
    return () => {
      alive = false;
    };
  }, [c.id, c.cleared_at]);

  // Typing indicator channel
  const typingChannel = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  useEffect(() => {
    const supabase = createClient();
    let ch: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      ch = supabase.channel(`conv:${c.id}`, { config: { private: true, broadcast: { self: false } } });
      ch.on("broadcast", { event: "typing" }, ({ payload }) => {
        const p = payload as { email: string; name: string };
        if (p.email?.toLowerCase() === myEmail) return;
        useChat.getState().setTyping(c.id, { email: p.email, name: p.name, until: Date.now() + 4000 });
      }).subscribe();
      typingChannel.current = ch;
    })();
    return () => {
      cancelled = true;
      typingChannel.current = null;
      if (ch) void supabase.removeChannel(ch);
    };
  }, [c.id, myEmail]);

  const lastTypingSent = useRef(0);
  const onTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSent.current < 2500) return;
    lastTypingSent.current = now;
    void typingChannel.current?.send({
      type: "broadcast",
      event: "typing",
      payload: { email: me.email, name: me.full_name || me.email },
    });
  }, [me.email, me.full_name]);

  // Mark as read while visible
  const lastMessage = messages?.[messages.length - 1];
  useEffect(() => {
    if (!lastMessage || document.hidden) return;
    markRead(c.id);
  }, [c.id, lastMessage?.id, c.unread_count, lastMessage]);
  useEffect(() => {
    const onVisible = () => !document.hidden && markRead(c.id);
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [c.id]);

  // Scrolling behaviour
  const prevCount = useRef(0);
  const initialScrollDone = useRef(false);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !messages) return;
    if (!initialScrollDone.current && messages.length) {
      const divider = el.querySelector("[data-unread-divider]");
      if (divider) (divider as HTMLElement).scrollIntoView({ block: "center" });
      else el.scrollTop = el.scrollHeight;
      initialScrollDone.current = true;
      prevCount.current = messages.length;
      return;
    }
    const added = messages.length - prevCount.current;
    prevCount.current = messages.length;
    if (added <= 0 || loadingOlder) return;
    const last = messages[messages.length - 1];
    const mine = last?.sender_email.toLowerCase() === myEmail;
    if (atBottom || mine) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    else setNewBelow((n) => n + added);
  }, [messages, atBottom, myEmail, loadingOlder]);

  const loadOlder = useCallback(async () => {
    if (loadingOlder || !hasMore || !messages?.length) return false;
    const el = scrollRef.current;
    setLoadingOlder(true);
    const prevHeight = el?.scrollHeight ?? 0;
    try {
      const older = await fetchMessages(c.id, messages[0].created_at, c.cleared_at);
      useChat.getState().prependMessages(c.id, older, older.length === PAGE);
      requestAnimationFrame(() => {
        if (el) el.scrollTop = el.scrollHeight - prevHeight + el.scrollTop;
      });
      return older.length > 0;
    } finally {
      setLoadingOlder(false);
    }
  }, [loadingOlder, hasMore, messages, c.id, c.cleared_at]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAtBottom(bottom);
    if (bottom) setNewBelow(0);
    if (el.scrollTop < 120) void loadOlder();
  };

  const jumpTo = useCallback(
    async (messageId: string) => {
      for (let i = 0; i < 10; i++) {
        const node = document.getElementById(`msg-${messageId}`);
        if (node) {
          node.scrollIntoView({ behavior: "smooth", block: "center" });
          setHighlight(messageId);
          setTimeout(() => setHighlight(null), 1800);
          return;
        }
        const more = await loadOlder();
        if (!more) break;
        await new Promise((r) => setTimeout(r, 50));
      }
      toast("That message isn't available anymore");
    },
    [loadOlder],
  );

  // Jump to a message picked from search
  useEffect(() => {
    if (focus?.conversationId === c.id && messages?.length) {
      const target = focus.messageId;
      const t = setTimeout(() => {
        setFocusMessage(null);
        void jumpTo(target);
      }, 0);
      return () => clearTimeout(t);
    }
  }, [focus, c.id, messages?.length, jumpTo]);

  const byId = useMemo(() => new Map((messages ?? []).map((m) => [m.id, m])), [messages]);

  const appRecipients = others.filter((p) => p.user_id);
  const tickFor = (m: Message): TickState => {
    if (m.status === "sending") return "sending";
    if (m.status === "failed") return "failed";
    if (!appRecipients.length) return "sent";
    const readAll =
      settings.readReceipts &&
      appRecipients.every((p) => p.read_receipts && p.last_read_at && p.last_read_at >= m.created_at);
    return readAll ? "read" : "delivered";
  };

  const onRetry = useCallback(
    async (m: Message) => {
      useChat.getState().upsertMessage({ ...m, status: "sending", error: null });
      try {
        await api(`/api/messages/${m.id}/retry`, { method: "POST" });
        const { data } = await createClient().from("messages").select("*, attachments(*)").eq("id", m.id).single();
        if (data) useChat.getState().upsertMessage(data as Message);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) {
          removeMessage(c.id, m.id);
          toast.error("This message never reached the server — please send it again.");
        } else {
          useChat.getState().upsertMessage({ ...m, status: "failed" });
          toast.error(e instanceof Error ? e.message : "Still couldn't send");
        }
      }
    },
    [c.id],
  );

  const onOpenImage = useCallback((src: { path?: string; url?: string; name: string }) => setLightbox(src), []);
  const onReply = useCallback(
    (m: Message) => {
      setReplyTo(c.id, m);
      composerRef.current?.focus();
    },
    [c.id, setReplyTo],
  );

  // Header subtitle
  let subtitle: string;
  const typingNames = typing?.map((t) => t.name.split(" ")[0]) ?? [];
  if (typingNames.length) {
    subtitle = c.is_group ? `${typingNames.join(", ")} ${typingNames.length > 1 ? "are" : "is"} typing…` : "typing…";
  } else if (c.is_group) {
    subtitle = ["You", ...others.map((p) => participantName(p))].join(", ");
  } else if (direct && !direct.user_id) {
    subtitle = `${direct.email} · not on ChatIT, chatting by email`;
  } else if (direct?.user_id && online[direct.user_id]) {
    subtitle = "online";
  } else {
    subtitle = (direct && lastSeen(direct.last_seen_at)) || direct?.email || "";
  }

  const gmailDown = gmail !== null && !gmail.connected;

  return (
    <div
      className="relative flex min-w-0 flex-1 flex-col"
      onDragEnter={(e) => {
        if (e.dataTransfer.types.includes("Files")) setDragging(true);
      }}
    >
      {/* Header */}
      <header className="z-10 flex h-16 shrink-0 items-center gap-3 border-l border-border bg-panel-header px-2 sm:px-4">
        <Button asChild variant="ghost" size="icon" className="rounded-full md:hidden" aria-label="Back">
          <Link href="/chat">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <button type="button" onClick={() => setInfoOpen(true)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left">
          <UserAvatar
            name={title}
            seed={c.is_group ? c.id : direct?.email ?? c.id}
            src={conversationAvatar(c, me)}
            group={c.is_group}
            className="size-10"
          />
          <span className="min-w-0">
            <span className="block truncate font-medium">{title}</span>
            <span className={cn("block truncate text-xs text-muted-foreground", typingNames.length && "text-unread")}>{subtitle}</span>
          </span>
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" aria-label="Chat menu">
              <EllipsisVertical className="size-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setInfoOpen(true)}>
              <Info /> {c.is_group ? "Group info" : "Contact info"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => updateConversation(c.id, { muted: !c.muted })}>
              <BellOff /> {c.muted ? "Unmute notifications" : "Mute notifications"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => updateConversation(c.id, { pinned: !c.pinned })}>
              <Pin /> {c.pinned ? "Unpin chat" : "Pin chat"}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => updateConversation(c.id, { archived: !c.archived })}>
              {c.archived ? <ArchiveRestore /> : <Archive />} {c.archived ? "Unarchive chat" : "Archive chat"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setConfirm("clear")}>
              <Eraser /> Clear chat
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}>
              <Trash2 /> Delete chat
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Messages */}
      <div ref={scrollRef} onScroll={onScroll} className="chat-wallpaper thin-scrollbar relative min-h-0 flex-1 overflow-y-auto pb-3">
        <div className="flex justify-center px-4 pt-4 pb-2">
          <div className="flex max-w-md items-start gap-2 rounded-lg bg-[oklch(0.95_0.05_90)] px-3 py-2 text-center text-xs text-[oklch(0.4_0.05_80)] shadow-sm dark:bg-[oklch(0.3_0.03_80)] dark:text-[oklch(0.88_0.05_85)]">
            <Lock className="mt-0.5 size-3 shrink-0" />
            <span>
              Messages are delivered through Gmail. {direct && !direct.user_id ? `${direct.email} receives them as emails and can reply from their inbox.` : "Each message is also an email in your Gmail."}
            </span>
          </div>
        </div>

        {loadingOlder ? (
          <div className="flex justify-center py-2">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        ) : null}

        {!messages ? (
          <div className="flex justify-center py-10">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex justify-center py-10">
            <span className="rounded-lg bg-panel/90 px-4 py-2 text-sm text-muted-foreground shadow-sm">
              No messages yet — say hi 👋
            </span>
          </div>
        ) : (
          messages.map((m, i) => {
            const prev = messages[i - 1];
            const newDay = !prev || daySeparator(prev.created_at) !== daySeparator(m.created_at) || prev.created_at.slice(0, 10) !== m.created_at.slice(0, 10);
            const sameSender =
              prev &&
              !newDay &&
              prev.kind !== "system" &&
              prev.sender_email.toLowerCase() === m.sender_email.toLowerCase() &&
              new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60 * 1000;
            const mine = m.sender_email.toLowerCase() === myEmail;
            const showUnread =
              firstUnreadAt !== null &&
              !mine &&
              m.created_at > firstUnreadAt &&
              (!prev || prev.created_at <= firstUnreadAt || prev.sender_email.toLowerCase() === myEmail) &&
              !messages.slice(0, i).some((x) => x.created_at > firstUnreadAt && x.sender_email.toLowerCase() !== myEmail);
            const sender = c.participants.find((p) => p.email.toLowerCase() === m.sender_email.toLowerCase());
            const replied = m.reply_to_id ? byId.get(m.reply_to_id) : undefined;
            return (
              <Fragment key={m.id}>
                {newDay ? (
                  <div className="sticky top-1 z-[5] flex justify-center py-2">
                    <span className="rounded-lg bg-panel/95 px-3 py-1 text-xs text-muted-foreground uppercase shadow-sm">
                      {daySeparator(m.created_at)}
                    </span>
                  </div>
                ) : null}
                {showUnread ? (
                  <div data-unread-divider className="my-2 flex justify-center bg-panel/40 py-1">
                    <span className="rounded-full bg-panel px-3 py-1 text-xs font-medium text-unread shadow-sm">
                      {unreadAtOpen} unread message{unreadAtOpen === 1 ? "" : "s"}
                    </span>
                  </div>
                ) : null}
                <MessageBubble
                  m={m}
                  mine={mine}
                  first={!sameSender}
                  showSender={c.is_group && !sameSender}
                  senderLabel={sender ? participantName(sender) : m.sender_name || m.sender_email}
                  tick={mine ? tickFor(m) : null}
                  quoted={
                    m.reply_to_id
                      ? {
                          name: replied ? replied.sender_name || replied.sender_email.split("@")[0] : "Message",
                          text: replied
                            ? replied.deleted_at
                              ? "This message was deleted"
                              : replied.body || (replied.kind === "image" ? "📷 Photo" : "📎 File")
                            : "Tap to view the original message",
                          mine: replied?.sender_email.toLowerCase() === myEmail,
                          color: colorFor(replied?.sender_email ?? "x"),
                        }
                      : null
                  }
                  highlighted={highlight === m.id}
                  onReply={onReply}
                  onDelete={setToDeleteMsg}
                  onRetry={onRetry}
                  onOpenImage={onOpenImage}
                  onJumpTo={jumpTo}
                />
              </Fragment>
            );
          })
        )}
      </div>

      {!atBottom ? (
        <button
          type="button"
          onClick={() => {
            scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
            setNewBelow(0);
          }}
          className="absolute right-5 bottom-20 z-10 flex size-11 cursor-pointer items-center justify-center rounded-full bg-panel text-muted-foreground shadow-md"
          aria-label="Scroll to latest"
        >
          <ChevronsDown className="size-5" />
          {newBelow ? (
            <span className="absolute -top-1.5 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-unread px-1 text-[11px] font-semibold text-white">
              {newBelow}
            </span>
          ) : null}
        </button>
      ) : null}

      <Composer ref={composerRef} conversationId={c.id} onTyping={onTyping} disabled={gmailDown} />

      {dragging ? (
        <div
          className="absolute inset-0 z-30 flex items-center justify-center bg-panel/85 backdrop-blur-sm"
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={(e) => {
            if (e.currentTarget === e.target) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const files = Array.from(e.dataTransfer.files);
            if (files.length) composerRef.current?.addFiles(files);
          }}
        >
          <div className="pointer-events-none flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-primary px-16 py-12 text-primary">
            <Upload className="size-10" />
            <span className="font-medium">Drop files to send</span>
          </div>
        </div>
      ) : null}

      <Lightbox image={lightbox} onClose={() => setLightbox(null)} />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "clear" ? "Clear this chat?" : "Delete this chat?"}
        description={
          confirm === "clear"
            ? "Messages will be removed from this chat for you only. Emails in Gmail are not affected."
            : "The chat is removed from your list for you only. It reappears if a new message arrives. Emails in Gmail are not affected."
        }
        confirmLabel={confirm === "clear" ? "Clear chat" : "Delete chat"}
        destructive
        onConfirm={() => {
          if (confirm === "clear") void updateConversation(c.id, { clear: true });
          if (confirm === "delete") {
            void updateConversation(c.id, { delete: true });
            router.push("/chat");
          }
          setConfirm(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(toDeleteMsg)}
        onOpenChange={(o) => !o && setToDeleteMsg(null)}
        title="Delete message for everyone?"
        description="The message is removed from the chat for everyone. Note: the email copy that was already delivered to Gmail inboxes can't be recalled."
        confirmLabel="Delete for everyone"
        destructive
        onConfirm={() => {
          if (toDeleteMsg) void deleteMessageForEveryone(toDeleteMsg);
          setToDeleteMsg(null);
        }}
      />
    </div>
  );
}

function Lightbox({ image, onClose }: { image: { url?: string; path?: string; name: string } | null; onClose: () => void }) {
  return (
    <Dialog open={Boolean(image)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent showCloseButton={false} className="max-h-[95dvh] max-w-[95vw] border-0 bg-transparent p-0 shadow-none sm:max-w-[90vw]">
        <DialogTitle className="sr-only">{image?.name ?? "Image"}</DialogTitle>
        <div className="flex items-center justify-end gap-2">
          {image?.path ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                const url = await getSignedUrl(image.path!, image.name);
                if (url) window.open(url, "_blank", "noopener");
              }}
            >
              <Download /> Download
            </Button>
          ) : null}
          <Button variant="secondary" size="icon-sm" onClick={onClose} aria-label="Close">
            <X />
          </Button>
        </div>
        {image?.url ? <img src={image.url} alt={image.name} className="mx-auto max-h-[85dvh] rounded-md object-contain" /> : null}
      </DialogContent>
    </Dialog>
  );
}
