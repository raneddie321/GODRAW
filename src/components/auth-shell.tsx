import Link from "next/link";

import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

/** Full-screen branded backdrop used by sign-in and setup. */
export function AuthShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute right-[-10%] bottom-[-20%] h-[420px] w-[420px] rounded-full bg-sky-400/10 blur-3xl" />
        <div className="chat-wallpaper absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      </div>
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="size-9" />
          <span className="text-xl font-semibold tracking-tight">ChatIT</span>
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 items-start justify-center px-4 pt-4 pb-16 sm:items-center sm:pt-0">
        <div
          className={cn(
            "w-full rounded-3xl border bg-card/90 p-7 shadow-2xl shadow-primary/5 backdrop-blur-xl sm:p-10",
            wide ? "max-w-xl" : "max-w-md",
          )}
        >
          {children}
        </div>
      </main>
      <footer className="relative z-10 pb-6 text-center text-xs text-muted-foreground">
        <Link href="/privacy" className="hover:underline">Privacy</Link>
        <span className="mx-2">·</span>
        <Link href="/terms" className="hover:underline">Terms</Link>
        <span className="mx-2">·</span>A RanEddie product
      </footer>
    </div>
  );
}
