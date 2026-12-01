"use client";

import { SquarePen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChatitIdBadge } from "@/components/chatit-id-badge";
import { useChat } from "./store";

export function EmptyState() {
  const me = useChat((s) => s.me);
  const setPanel = useChat((s) => s.setPanel);
  return (
    <div className="chat-wallpaper flex flex-1 flex-col items-center justify-center px-10 text-center">
      {me ? <ChatitIdBadge id={me.chatit_id} size="lg" /> : null}
      <h2 className="mt-10 max-w-md font-display text-3xl font-bold tracking-tight text-balance">
        Share your stamp. Start a conversation.
      </h2>
      <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
        Friends find you by the ID on your stamp. Tap it to copy, or start a chat with someone else&apos;s ID.
      </p>
      <Button size="lg" className="mt-8 h-11 rounded-xl px-5" onClick={() => setPanel("new-chat")}>
        <SquarePen /> New chat
      </Button>
    </div>
  );
}
