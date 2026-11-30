import { Lock, Mail, MessageCircle, Zap } from "lucide-react";

import { Logo } from "@/components/logo";

export function EmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center border-l bg-panel-header px-10 text-center">
      <div className="relative mb-8">
        <div className="absolute inset-0 -z-0 scale-150 rounded-full bg-primary/10 blur-2xl" />
        <Logo className="relative size-24" />
      </div>
      <h2 className="text-3xl font-light tracking-tight">GoDraw for Web</h2>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        Chat with anyone who has an email address. Messages travel through your own Gmail account — people on GoDraw see
        them instantly, everyone else gets a regular email they can reply to.
      </p>
      <div className="mt-8 grid max-w-lg gap-3 text-left text-sm sm:grid-cols-3">
        <div className="rounded-lg bg-panel p-3">
          <Zap className="mb-2 size-4 text-primary" /> Real-time between GoDraw users
        </div>
        <div className="rounded-lg bg-panel p-3">
          <Mail className="mb-2 size-4 text-primary" /> Works with any email address
        </div>
        <div className="rounded-lg bg-panel p-3">
          <MessageCircle className="mb-2 size-4 text-primary" /> Photos, files, groups & replies
        </div>
      </div>
      <p className="mt-10 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3" /> Your Google tokens are encrypted at rest. Only you can read your chats.
      </p>
    </div>
  );
}
