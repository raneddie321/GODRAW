"use client";

import { Fingerprint, Lock, MessageSquarePlus, Users, Zap } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { ChatitIdBadge } from "@/components/chatit-id-badge";
import { useChat } from "./store";

export function EmptyState() {
  const me = useChat((s) => s.me);
  const setPanel = useChat((s) => s.setPanel);
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden border-l bg-panel-header px-10 text-center">
      <div aria-hidden className="absolute top-1/3 left-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/15 blur-3xl" />
      <Logo className="relative size-24" />
      <h2 className="relative mt-8 text-3xl font-semibold tracking-tight">ChatIT for Web</h2>
      <p className="relative mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        Pick a chat on the left, or start a new one with a friend&apos;s ChatIT ID.
      </p>
      <div className="relative mt-6 flex flex-col items-center gap-3">
        <Button onClick={() => setPanel("new-chat")}>
          <MessageSquarePlus /> New chat
        </Button>
        {me ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            Your ID <ChatitIdBadge id={me.chatit_id} size="sm" />
          </div>
        ) : null}
      </div>
      <div className="relative mt-10 grid max-w-xl gap-3 text-left text-sm sm:grid-cols-3">
        <div className="rounded-xl border bg-panel p-4">
          <Zap className="mb-2 size-4 text-primary" /> Real-time messages and read receipts
        </div>
        <div className="rounded-xl border bg-panel p-4">
          <Fingerprint className="mb-2 size-4 text-primary" /> Find people by ChatIT ID
        </div>
        <div className="rounded-xl border bg-panel p-4">
          <Users className="mb-2 size-4 text-primary" /> Groups, photos, files and replies
        </div>
      </div>
      <p className="relative mt-10 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3" /> Your email address is never shown to other people.
      </p>
    </div>
  );
}
