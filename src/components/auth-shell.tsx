import Link from "next/link";

import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

/** Branded backdrop used by sign-in and setup: paper, dot grid, one centered card. */
export function AuthShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="chat-wallpaper relative flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="size-9" />
          <span className="font-display text-xl font-bold tracking-tight">ChatIT</span>
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-4 pt-4 pb-16 sm:items-center sm:pt-0">
        <div
          className={cn(
            "w-full rounded-[28px] border bg-card p-7 shadow-[0_24px_60px_-28px_rgba(27,26,51,0.35)] sm:p-10",
            wide ? "max-w-xl" : "max-w-md",
          )}
        >
          {children}
        </div>
      </main>
      <footer className="flex justify-center gap-5 pb-6 text-xs text-muted-foreground">
        <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
        <Link href="/terms" className="hover:text-foreground">Terms</Link>
        <span>Made by RanEddie</span>
      </footer>
    </div>
  );
}
