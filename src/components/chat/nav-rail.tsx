"use client";

import { Archive, LogOut, MessageSquareText, Settings, SquarePen, Users } from "lucide-react";
import { useClerk } from "@clerk/react";

import { Logo } from "@/components/logo";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { signOut } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useChat, type Panel } from "./store";
import { UserAvatar } from "./user-avatar";

function RailButton({
  label,
  active,
  onClick,
  children,
  badge,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  badge?: number;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          aria-current={active ? "page" : undefined}
          className={cn(
            "relative flex size-11 cursor-pointer items-center justify-center rounded-xl text-rail-foreground transition-colors hover:bg-white/8 hover:text-white focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
            active && "bg-white/10 text-white",
          )}
        >
          {children}
          {badge ? (
            <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-stamp px-1 text-[10px] font-semibold text-stamp-ink">
              {badge > 99 ? "99+" : badge}
            </span>
          ) : null}
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Desktop navigation rail (hidden on phones, where the sidebar menu is used). */
export function NavRail() {
  const me = useChat((s) => s.me);
  const panel = useChat((s) => s.panel);
  const setPanel = useChat((s) => s.setPanel);
  const unread = useChat((s) => s.conversations.reduce((n, c) => n + (c.muted || c.archived ? 0 : Number(c.unread_count)), 0));
  const clerk = useClerk();
  const go = (p: Panel) => setPanel(panel === p ? null : p);

  return (
    <nav className="hidden h-full w-[68px] shrink-0 flex-col items-center gap-1.5 bg-rail py-4 md:flex" aria-label="Main">
      <Logo className="mb-4 size-10" />
      <RailButton label="Chats" active={!panel} onClick={() => setPanel(null)} badge={unread}>
        <MessageSquareText className="size-5" />
      </RailButton>
      <RailButton label="New chat" active={panel === "new-chat"} onClick={() => go("new-chat")}>
        <SquarePen className="size-5" />
      </RailButton>
      <RailButton label="New group" active={panel === "new-group"} onClick={() => go("new-group")}>
        <Users className="size-5" />
      </RailButton>
      <RailButton label="Archived" active={panel === "archived"} onClick={() => go("archived")}>
        <Archive className="size-5" />
      </RailButton>
      <div className="flex-1" />
      <RailButton label="Settings" active={panel === "settings"} onClick={() => go("settings")}>
        <Settings className="size-5" />
      </RailButton>
      <RailButton label="Log out" onClick={() => void signOut(clerk)}>
        <LogOut className="size-5" />
      </RailButton>
      <button
        type="button"
        onClick={() => go("profile")}
        aria-label="Your profile"
        className={cn(
          "mt-2 cursor-pointer rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-rail transition-shadow hover:ring-white/40",
          panel === "profile" && "ring-primary",
        )}
      >
        {me ? <UserAvatar name={me.full_name || "You"} seed={me.chatit_id} src={me.avatar_url} className="size-9" /> : <span className="block size-9 rounded-full bg-white/10" />}
      </button>
    </nav>
  );
}
