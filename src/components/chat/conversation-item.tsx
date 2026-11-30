"use client";

import { memo } from "react";
import Link from "next/link";
import { Archive, BellOff, ChevronDown, Mail, Pin, PinOff, Trash2, CheckCheck, ArchiveRestore } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ConversationSummary, Profile } from "@/lib/types";
import { UserAvatar } from "./user-avatar";
import { chatListTime, conversationAvatar, conversationTitle, otherParticipants, participantName } from "./format";
import { useChat } from "./store";
import { updateConversation } from "./actions";
import { Ticks } from "./ticks";

function ConversationItemImpl({
  c,
  me,
  active,
  onDelete,
}: {
  c: ConversationSummary;
  me: Profile | null;
  active: boolean;
  onDelete: (c: ConversationSummary) => void;
}) {
  const title = conversationTitle(c, me);
  const others = otherParticipants(c, me);
  const direct = !c.is_group ? others[0] : undefined;
  const online = useChat((s) => Boolean(direct?.user_id && s.online[direct.user_id]));
  const typing = useChat((s) => s.typing[c.id]?.length ?? 0);
  const unread = Number(c.unread_count);
  const fromMe = c.last_message_sender_email?.toLowerCase() === me?.email.toLowerCase();

  let senderPrefix = "";
  if (c.is_group && c.last_message_sender_email && c.last_message_preview) {
    if (fromMe) senderPrefix = "You: ";
    else {
      const p = c.participants.find((x) => x.email.toLowerCase() === c.last_message_sender_email?.toLowerCase());
      senderPrefix = `${p ? participantName(p).split(" ")[0] : c.last_message_sender_email.split("@")[0]}: `;
    }
  }

  // Delivery state of my last message in the list preview
  let tick: "sent" | "delivered" | "read" | null = null;
  if (fromMe && c.last_message_at && !c.is_group && direct) {
    if (!direct.user_id) tick = "sent";
    else if (direct.read_receipts && me?.settings.readReceipts !== false && direct.last_read_at && direct.last_read_at >= c.last_message_at)
      tick = "read";
    else tick = "delivered";
  }

  return (
    <div className="group relative">
      <Link
        href={`/chat/${c.id}`}
        className={cn(
          "flex items-center gap-3 px-3 py-0 transition-colors hover:bg-hover",
          active && "bg-selected hover:bg-selected",
        )}
      >
        <UserAvatar
          name={title}
          seed={c.is_group ? c.id : direct?.email ?? c.id}
          src={conversationAvatar(c, me)}
          group={c.is_group}
          online={online}
          className="size-12"
        />
        <div className="flex min-w-0 flex-1 flex-col justify-center border-b border-border/60 py-3 group-last:border-b-0">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15.5px] font-medium">{title}</span>
            <span className={cn("shrink-0 text-xs text-muted-foreground", unread > 0 && !c.muted && "text-unread font-medium")}>
              {chatListTime(c.last_message_at ?? c.created_at)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="flex min-w-0 flex-1 items-center gap-1 text-sm text-muted-foreground">
              {typing ? (
                <span className="truncate text-unread font-medium">typing…</span>
              ) : (
                <>
                  {tick ? <Ticks state={tick} className="shrink-0" /> : null}
                  {!c.last_message_preview && !c.is_group && direct && !direct.user_id ? (
                    <Mail className="size-3.5 shrink-0" />
                  ) : null}
                  <span className="truncate">
                    {senderPrefix}
                    {c.last_message_preview ??
                      (direct && !direct.user_id ? `Chat with ${direct.email} by email` : "Tap to start chatting")}
                  </span>
                </>
              )}
            </span>
            {c.muted ? <BellOff className="size-4 shrink-0 text-muted-foreground" /> : null}
            {c.pinned ? <Pin className="size-4 shrink-0 rotate-45 text-muted-foreground" /> : null}
            {unread > 0 ? (
              <span
                className={cn(
                  "flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold text-white",
                  c.muted ? "bg-muted-foreground" : "bg-unread",
                )}
              >
                {unread > 99 ? "99+" : unread}
              </span>
            ) : null}
            <span className="w-0 transition-all group-hover:w-5" />
          </div>
        </div>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          className="absolute right-2 bottom-3 flex size-6 cursor-pointer items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100"
          aria-label="Chat options"
        >
          <ChevronDown className="size-5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => updateConversation(c.id, { archived: !c.archived })}>
            {c.archived ? <ArchiveRestore /> : <Archive />} {c.archived ? "Unarchive chat" : "Archive chat"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => updateConversation(c.id, { muted: !c.muted })}>
            <BellOff /> {c.muted ? "Unmute notifications" : "Mute notifications"}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => updateConversation(c.id, { pinned: !c.pinned })}>
            {c.pinned ? <PinOff /> : <Pin />} {c.pinned ? "Unpin chat" : "Pin chat"}
          </DropdownMenuItem>
          {unread > 0 ? (
            <DropdownMenuItem onSelect={() => updateConversation(c.id, { read: true })}>
              <CheckCheck /> Mark as read
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onDelete(c)}>
            <Trash2 /> Delete chat
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export const ConversationItem = memo(ConversationItemImpl);
