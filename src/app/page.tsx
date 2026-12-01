import Link from "next/link";
import { CheckCheck, FileText } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

const STEPS = [
  { title: "Sign in with RanEddie ID", text: "The same account you use for every RanEddie app." },
  { title: "Get your stamp", text: "A seven-character ChatIT ID that friends use to find you. Your email stays private." },
  { title: "Connect your mailbox", text: "Gmail delivers your messages, so every chat is also kept in your own inbox. Outlook and Yahoo are on the way." },
];

const FEATURES = [
  ["Instant delivery", "Messages, typing and read receipts appear the moment they happen."],
  ["Find people by ID", "No phone numbers, no searchable email addresses. Just a stamp you choose to share."],
  ["Photos and files", "Send images and documents up to 20 MB in any chat."],
  ["Groups", "Bring up to 50 people into one conversation."],
  ["Search", "Find any chat or message from the search bar."],
  ["Your copy, your inbox", "Every conversation is backed up in the mailbox you connect."],
];

function Stamp() {
  return (
    <div className="inline-flex rotate-[-4deg] drop-shadow-[0_18px_30px_rgba(27,26,51,0.25)]">
      <div className="stamp [--perf:7px]">
        <div className="p-4">
        <div className="rounded-sm border-2 border-dashed border-stamp-ink/70 px-5 py-3">
          <div className="font-display text-sm font-semibold text-stamp-ink/70">ChatIT ID</div>
          <div className="mt-1 font-mono text-4xl font-semibold tracking-[0.14em] text-stamp-ink">MAY-A7K2</div>
          <div className="mt-2 text-sm text-stamp-ink/70">Maya Alvarez</div>
        </div>
        </div>
      </div>
    </div>
  );
}

function Preview() {
  return (
    <div className="w-full max-w-[420px] overflow-hidden rounded-[28px] border bg-panel shadow-[0_30px_80px_-30px_rgba(27,26,51,0.45)]">
      <div className="flex items-center gap-3 border-b px-5 py-4">
        <span className="flex size-10 items-center justify-center rounded-full bg-[#a695e7] text-sm font-medium text-white">MA</span>
        <div>
          <div className="font-display font-semibold">Maya Alvarez</div>
          <div className="text-xs text-primary">typing…</div>
        </div>
      </div>
      <div className="chat-wallpaper space-y-2 px-4 py-5 text-[14px]">
        <div className="max-w-[80%] rounded-[20px] border bg-bubble-in px-3.5 py-2">Are we still on for the gallery opening tonight?</div>
        <div className="ml-auto flex max-w-[80%] items-end gap-2 rounded-[20px] bg-bubble-out px-3.5 py-2 text-bubble-out-foreground">
          Yes. Sending the tickets now
          <CheckCheck className="size-4 shrink-0 text-tick-read" />
        </div>
        <div className="ml-auto flex w-56 items-center gap-3 rounded-[20px] rounded-tr-md bg-bubble-out p-2.5 text-bubble-out-foreground">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/10">
            <FileText className="size-5" />
          </span>
          <span className="text-xs">
            <span className="block font-medium">tickets.pdf</span>
            <span className="opacity-60">212 KB</span>
          </span>
        </div>
        <div className="max-w-[80%] rounded-[20px] border bg-bubble-in px-3.5 py-2">Perfect, see you at 7</div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="size-9" />
          <span className="font-display text-xl font-bold tracking-tight">ChatIT</span>
        </Link>
        <Button asChild variant="outline" className="rounded-xl">
          <Link href="/login">Sign in</Link>
        </Button>
      </header>

      <main>
        <section className="chat-wallpaper border-b">
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pt-14 pb-24 lg:grid-cols-[1.1fr_1fr] lg:pt-24 lg:pb-32">
            <div>
              <Stamp />
              <h1 className="mt-12 max-w-xl font-display text-[clamp(2.75rem,6vw,4.75rem)] leading-[0.98] font-extrabold tracking-[-0.03em] text-balance">
                Messages that travel like letters and arrive like chat.
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
                ChatIT is a messenger for the RanEddie community. Everyone gets a stamp, a short ID friends use to reach
                them, and every conversation is kept in your own mailbox.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="h-12 rounded-xl px-6 text-[15px]">
                  <Link href="/login">Sign in with RanEddie ID</Link>
                </Button>
                <Button asChild size="lg" variant="ghost" className="h-12 rounded-xl px-5 text-[15px]">
                  <a href="#how">How it works</a>
                </Button>
              </div>
            </div>
            <div className="flex justify-center lg:justify-end">
              <Preview />
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-5 py-24">
          <h2 className="max-w-xl font-display text-4xl font-bold tracking-tight">Set up in about a minute</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-2 border-foreground pt-5">
                <span className="font-display text-5xl font-extrabold text-primary">{i + 1}</span>
                <h3 className="mt-4 font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-rail text-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 lg:grid-cols-[1fr_1.4fr]">
            <h2 className="font-display text-4xl font-bold tracking-tight text-balance">
              Everything a messenger should do, with nothing to set up twice.
            </h2>
            <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {FEATURES.map(([t, d]) => (
                <div key={t}>
                  <dt className="font-display text-lg font-semibold">{t}</dt>
                  <dd className="mt-1.5 leading-relaxed text-white/65">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-20 sm:flex-row sm:items-center">
          <h2 className="font-display text-3xl font-bold tracking-tight">Get your stamp.</h2>
          <Button asChild size="lg" className="h-12 rounded-xl px-6 text-[15px]">
            <Link href="/login">Sign in with RanEddie ID</Link>
          </Button>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Logo className="size-6" /> ChatIT, made by RanEddie
          </div>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
