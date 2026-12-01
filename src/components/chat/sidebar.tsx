"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  EllipsisVertical,
  LogOut,
  MailWarning,
  MessageSquarePlus,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { connectGoogle, signOut } from "@/lib/auth-client";
import { useClerk } from "@clerk/react";
import type { ConversationSummary } from "@/lib/types";
import { useChat, setFocusMessage } from "./store";
import { ConversationItem } from "./conversation-item";
import { UserAvatar } from "./user-avatar";
import { chatListTime, conversationTitle, participantName } from "./format";
import { ConfirmDialog } from "./confirm-dialog";
import { updateConversation } from "./actions";
import { SidePanels } from "./side-panels";

type Filter = "all" | "unread" | "groups";

type SearchHit = {
  id: string;
  conversation_id: string;
  sender_email: string;
  sender_name: string | null;
  body: string;
  created_at: string;
};

export function Sidebar({ activeId }: { activeId: string | null }) {
  const me = useChat((s) => s.me);
  const gmail = useChat((s) => s.gmail);
  const conversations = useChat((s) => s.conversations);
  const loaded = useChat((s) => s.conversationsLoaded);
  const setPanel = useChat((s) => s.setPanel);
  const router = useRouter();
  const clerk = useClerk();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [toDelete, setToDelete] = useState<ConversationSummary | null>(null);

  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (q.length < 2) return;
    const t = setTimeout(async () => {
      const { data } = await createClient().rpc("search_messages", { q, max_results: 30 });
      setHits((data ?? []) as SearchHit[]);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const visible = useMemo(() => {
    return conversations.filter((c) => {
      if (c.archived) return false;
      if (filter === "unread" && Number(c.unread_count) === 0) return false;
      if (filter === "groups" && !c.is_group) return false;
      if (!q) return true;
      const hay = [conversationTitle(c, me), ...c.participants.map((p) => `${p.full_name ?? ""} ${p.chatit_id ?? ""}`)]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [conversations, filter, q, me]);

  const archivedCount = conversations.filter((c) => c.archived).length;
  const byId = useMemo(() => new Map(conversations.map((c) => [c.id, c])), [conversations]);

  return (
    <div className="relative flex h-full flex-col bg-panel">
      {/* Header */}
      <header className="flex h-[68px] shrink-0 items-center justify-between gap-2 bg-panel px-5">
        <button
          type="button"
          onClick={() => setPanel("profile")}
          className="flex cursor-pointer items-center gap-3 rounded-full md:hidden"
          aria-label="Open profile"
        >
          {me ? (
            <UserAvatar name={me.full_name || "You"} seed={me.chatit_id} src={me.avatar_url} className="size-10" />
          ) : (
            <Skeleton className="size-10 rounded-full" />
          )}
        </button>
        <h1 className="mr-auto font-display text-[26px] font-bold tracking-tight">Chats</h1>
        <div className="flex items-center gap-1 text-muted-foreground">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setPanel("new-chat")} aria-label="New chat">
                <MessageSquarePlus className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>New chat</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full md:hidden" aria-label="Menu">
                <EllipsisVertical className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setPanel("new-group")}>
                <Users /> New group
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setPanel("archived")}>
                <Archive /> Archived
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setPanel("settings")}>
                <Settings /> Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void signOut(clerk)}>
                <LogOut /> Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {gmail && !gmail.connected ? (
        <div className="mx-3 mb-2 flex items-start gap-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-950 dark:bg-amber-500/15 dark:text-amber-100">
          <MailWarning className="mt-0.5 size-5 shrink-0" />
          <div className="flex-1">
            <p className="font-medium">Gmail is disconnected</p>
            <p className="opacity-80">Messages can&apos;t be sent or received until you reconnect.</p>
            <Button size="sm" className="mt-2" onClick={() => connectGoogle("/chat")}>
              Reconnect Gmail
            </Button>
          </div>
        </div>
      ) : gmail?.error ? (
        <div className="mx-3 mb-2 flex items-start gap-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          <MailWarning className="mt-0.5 size-5 shrink-0" />
          <div className="flex-1">
            <p className="font-medium">Gmail sync problem</p>
            <p className="break-words opacity-90">{gmail.error}</p>
          </div>
        </div>
      ) : null}

      {/* Search + filters */}
      <div className="shrink-0 space-y-2 px-3 pb-2">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats and messages"
            className="h-10 w-full rounded-xl border border-transparent bg-secondary pr-9 pl-10 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/40 focus:bg-panel focus:ring-4 focus:ring-primary/10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-muted-foreground hover:bg-accent"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </div>
        <div className="flex gap-2">
          {(["all", "unread", "groups"] as Filter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1 text-sm text-muted-foreground capitalize transition-colors hover:bg-hover",
                filter === f && "border-foreground bg-foreground text-background hover:bg-foreground",
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        {archivedCount > 0 && !q ? (
          <button
            type="button"
            onClick={() => setPanel("archived")}
            className="flex w-full cursor-pointer items-center gap-6 px-6 py-3 text-left hover:bg-hover"
          >
            <Archive className="size-5 text-primary" />
            <span className="flex-1 font-medium">Archived</span>
            <span className="text-xs text-primary">{archivedCount}</span>
          </button>
        ) : null}

        {!loaded ? (
          <div className="space-y-1 p-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <Skeleton className="size-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : visible.length === 0 && !(q.length >= 2 && hits.length) ? (
          <div className="flex flex-col items-center gap-3 px-8 py-16 text-center text-sm text-muted-foreground">
            {q ? (
              <p>No chats or contacts found for “{query}”.</p>
            ) : filter !== "all" ? (
              <p>No {filter} chats.</p>
            ) : (
              <>
                <MessageSquarePlus className="size-10 opacity-60" />
                <p>No chats yet. Start one with the ChatIT ID of a friend.</p>
                <Button onClick={() => setPanel("new-chat")}>Start a chat</Button>
              </>
            )}
          </div>
        ) : (
          <>
            {q && visible.length ? (
              <div className="px-6 pt-2 pb-1 text-sm font-medium text-primary">Chats</div>
            ) : null}
            {visible.map((c) => (
              <ConversationItem key={c.id} c={c} me={me} active={c.id === activeId} onDelete={setToDelete} />
            ))}
          </>
        )}

        {q.length >= 2 && hits.length > 0 ? (
          <div className="pb-4">
            <div className="px-6 pt-4 pb-1 text-sm font-medium text-primary">Messages</div>
            {hits.map((h) => {
              const c = byId.get(h.conversation_id);
              if (!c) return null;
              const mine = h.sender_email.toLowerCase() === me?.email.toLowerCase();
              const p = c.participants.find((x) => x.email.toLowerCase() === h.sender_email.toLowerCase());
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setFocusMessage({ conversationId: h.conversation_id, messageId: h.id });
                    router.push(`/chat/${h.conversation_id}`);
                  }}
                  className="flex w-full cursor-pointer flex-col gap-0.5 border-b border-border/60 px-6 py-3 text-left hover:bg-hover"
                >
                  <span className="flex justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{conversationTitle(c, me)}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{chatListTime(h.created_at)}</span>
                  </span>
                  <span className="line-clamp-2 text-sm text-muted-foreground">
                    {c.is_group || mine ? `${mine ? "You" : p ? participantName(p) : h.sender_name || "ChatIT user"}: ` : ""}
                    <Highlight text={h.body} q={q} />
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <SidePanels activeId={activeId} />

      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this chat?"
        description="The chat and its messages will be removed from your chat list. Emails already in Gmail are not affected. The chat reappears if a new message arrives."
        confirmLabel="Delete chat"
        destructive
        onConfirm={() => {
          if (!toDelete) return;
          void updateConversation(toDelete.id, { delete: true });
          if (toDelete.id === activeId) router.push("/chat");
          setToDelete(null);
        }}
      />
    </div>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q);
  if (i < 0) return <>{text}</>;
  const start = Math.max(0, i - 30);
  return (
    <>
      {start > 0 ? "…" : ""}
      {text.slice(start, i)}
      <mark className="rounded-sm bg-primary/25 text-foreground">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
