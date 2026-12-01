"use client";

import { useParams } from "next/navigation";

import { cn } from "@/lib/utils";
import { useChat } from "./store";
import { useChatData } from "./use-chat-data";
import { Sidebar } from "./sidebar";
import { ChatView } from "./chat-view";
import { EmptyState } from "./empty-state";
import { ContactInfo } from "./contact-info";
import { NavRail } from "./nav-rail";

export function ChatApp() {
  const params = useParams<{ id?: string[] }>();
  const activeId = params.id?.[0] ?? null;
  useChatData(activeId);
  const infoOpen = useChat((s) => s.infoOpen);
  const active = useChat((s) => (activeId ? s.conversations.find((c) => c.id === activeId) : undefined));

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <div className="mx-auto flex h-full w-full max-w-[1760px] overflow-hidden bg-panel">
        <NavRail />
        <aside
          className={cn(
            "relative h-full w-full shrink-0 border-r md:w-[340px] lg:w-[380px] xl:w-[400px]",
            activeId ? "hidden md:block" : "block",
          )}
        >
          <Sidebar activeId={activeId} />
        </aside>
        <main className={cn("relative h-full min-w-0 flex-1", activeId ? "flex" : "hidden md:flex")}>
          {activeId ? <ChatView id={activeId} /> : <EmptyState />}
          {activeId && infoOpen && active ? <ContactInfo c={active} /> : null}
        </main>
      </div>
    </div>
  );
}
