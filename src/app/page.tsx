import Link from "next/link";
import {
  ArrowRight,
  AtSign,
  CheckCheck,
  FileText,
  Fingerprint,
  ImageIcon,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { RanEddieMark } from "@/components/raneddie-mark";

const FEATURES = [
  { icon: Zap, title: "Real-time", text: "Messages, typing indicators and read receipts arrive instantly." },
  { icon: Fingerprint, title: "Private ChatIT ID", text: "People find you by a 7-character ID. Your email stays private." },
  { icon: ImageIcon, title: "Photos & files", text: "Share images and documents up to 20 MB in any chat." },
  { icon: Users, title: "Group chats", text: "Bring up to 50 people together in one conversation." },
  { icon: Search, title: "Instant search", text: "Find any chat or message in a second." },
  { icon: Mail, title: "Backed by your mailbox", text: "Every message is also kept in your own Gmail — your data, your copy." },
];

const STEPS = [
  { icon: ShieldCheck, title: "Sign in with RanEddie ID", text: "One secure account for every RanEddie app." },
  { icon: AtSign, title: "Get your ChatIT ID", text: "A unique 7-character ID and a profile in under a minute." },
  { icon: Mail, title: "Connect your email", text: "Link Gmail to deliver your messages. Outlook and Yahoo are coming soon." },
];

function Bubble({ out, children, time }: { out?: boolean; children: React.ReactNode; time: string }) {
  return (
    <div className={`flex ${out ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${out ? "rounded-br-md bg-bubble-out" : "rounded-bl-md bg-bubble-in"}`}
      >
        {children}
        <span className="ml-2 inline-flex items-center gap-0.5 align-bottom text-[10px] text-bubble-meta">
          {time} {out ? <CheckCheck className="size-3.5 text-tick-read" /> : null}
        </span>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-dvh overflow-x-hidden bg-background">
      <header className="sticky top-0 z-30 border-b border-transparent bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <Logo className="size-9" />
            <span className="text-xl font-semibold tracking-tight">ChatIT</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <a href="#how">How it works</a>
            </Button>
            <Button asChild>
              <Link href="/login">Sign in</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-32 left-1/2 h-[560px] w-[1000px] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
            <div className="absolute top-40 right-0 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />
          </div>
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-12 pb-24 md:grid-cols-[1.05fr_1fr] md:pt-20">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                <Sparkles className="size-3.5 text-primary" /> A RanEddie product
              </span>
              <h1 className="mt-6 text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
                Chat that feels <span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">instant</span>.
                <br />
                Private by design.
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
                ChatIT is a fast, beautiful messenger for the RanEddie community. Find friends by their ChatIT ID, share
                photos and files, and keep a copy of every conversation in your own mailbox.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 gap-3 px-6 text-[15px]">
                  <Link href="/login">
                    <RanEddieMark className="bg-white/20 from-white/30 to-white/10 text-white dark:from-black/30 dark:to-black/10 dark:text-white" />
                    Sign in with RanEddie ID <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 px-6 text-[15px]">
                  <a href="#features">Explore features</a>
                </Button>
              </div>
              <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
                <Lock className="size-3.5" /> Free. No phone number. Your email is never shown to others.
              </p>
            </div>

            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-8 -z-10 rounded-[3rem] bg-gradient-to-br from-primary/30 via-transparent to-sky-400/20 blur-2xl" />
              <div className="overflow-hidden rounded-[2rem] border bg-panel shadow-2xl shadow-black/10">
                <div className="flex items-center gap-3 border-b bg-panel-header px-4 py-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-[#a695e7] text-sm font-medium text-white">MA</span>
                  <div className="flex-1">
                    <div className="text-sm font-medium">Maya Alvarez</div>
                    <div className="text-xs text-unread">typing…</div>
                  </div>
                  <span className="rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 font-mono text-[10px] tracking-widest text-primary">MAY-A7K2</span>
                </div>
                <div className="chat-wallpaper space-y-2 px-4 py-5">
                  <div className="flex justify-center pb-1">
                    <span className="rounded-md bg-panel/90 px-2 py-0.5 text-[10px] text-muted-foreground uppercase">Today</span>
                  </div>
                  <Bubble time="09:41">Are we still on for the gallery opening tonight? 🎨</Bubble>
                  <Bubble out time="09:42">Absolutely! Sending the tickets now</Bubble>
                  <div className="flex justify-end">
                    <div className="flex w-60 items-center gap-3 rounded-2xl rounded-br-md bg-bubble-out p-2.5 shadow-sm">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-primary/20 text-primary">
                        <FileText className="size-5" />
                      </span>
                      <span className="flex-1 text-xs">
                        <span className="block font-medium">tickets.pdf</span>
                        <span className="text-bubble-meta">212 KB</span>
                      </span>
                    </div>
                  </div>
                  <Bubble time="09:44">Perfect, see you at 7! 🙌</Bubble>
                </div>
                <div className="flex items-center gap-2 border-t bg-panel-header px-3 py-2.5">
                  <div className="h-9 flex-1 rounded-full bg-panel px-4 text-sm leading-9 text-muted-foreground">Type a message</div>
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <ArrowRight className="size-4" />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-t bg-panel py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Everything you expect from a messenger</h2>
              <p className="mt-4 text-muted-foreground">Polished, fast and private — on any device with a browser.</p>
            </div>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="group rounded-2xl border bg-background p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <f.icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-5xl px-5 py-24">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Up and running in a minute</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border bg-panel p-7">
                <span className="absolute -top-3 left-7 rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                  Step {i + 1}
                </span>
                <s.icon className="size-7 text-primary" />
                <h3 className="mt-5 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 flex justify-center">
            <Button asChild size="lg" className="h-12 px-7 text-[15px]">
              <Link href="/login">
                Get started <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <Logo className="size-6" /> <span>© {new Date().getFullYear()} ChatIT · A RanEddie product</span>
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
