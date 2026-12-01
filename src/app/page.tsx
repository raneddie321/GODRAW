import Link from "next/link";
import { CheckCheck, FileText, ImageIcon, Lock, Mail, Search, Users, Zap } from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { GoogleSignInButton } from "@/components/google-sign-in-button";

const FEATURES = [
  { icon: Zap, title: "Instant between users", text: "Messages between ChatIT users appear in real time, with typing indicators and read receipts." },
  { icon: Mail, title: "Reach any inbox", text: "Not on ChatIT? They get a normal email and their replies land right back in your chat." },
  { icon: ImageIcon, title: "Photos & files", text: "Share images and documents up to 20 MB — delivered as real Gmail attachments." },
  { icon: Users, title: "Group chats", text: "Create groups with anyone. Every member receives every message." },
  { icon: Search, title: "Search everything", text: "Find any chat, contact or message in a second." },
  { icon: Lock, title: "Your data, your Gmail", text: "Messages travel through your own Gmail account. Tokens are encrypted at rest." },
];

function Bubble({ out, children, time }: { out?: boolean; children: React.ReactNode; time: string }) {
  return (
    <div className={`flex ${out ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-lg px-3 py-1.5 text-sm shadow-sm ${out ? "rounded-tr-none bg-bubble-out" : "rounded-tl-none bg-bubble-in"}`}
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
    <div className="min-h-dvh bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="size-9" />
          <span className="text-xl font-semibold tracking-tight">ChatIT</span>
        </Link>
        <Button asChild variant="ghost">
          <Link href="/login">Sign in</Link>
        </Button>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-8 pb-20 md:grid-cols-2 md:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Mail className="size-3.5" /> Powered by your Gmail
            </span>
            <h1 className="mt-5 text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
              Messaging that reaches <span className="text-primary">every inbox</span>.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              ChatIT feels like the chat app you already love — but every message is delivered through Gmail. Chat
              instantly with friends on ChatIT, and with anyone else through plain email.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <GoogleSignInButton className="sm:w-auto" label="Get started with Google" />
            </div>
            <p className="mt-4 text-xs text-muted-foreground">Free. No new address. No phone number.</p>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/25 to-transparent blur-2xl" />
            <div className="overflow-hidden rounded-2xl border bg-panel shadow-2xl">
              <div className="flex items-center gap-3 bg-panel-header px-4 py-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-[#a695e7] text-sm font-medium text-white">MA</span>
                <div>
                  <div className="text-sm font-medium">Maya Alvarez</div>
                  <div className="text-xs text-unread">typing…</div>
                </div>
              </div>
              <div className="chat-wallpaper space-y-1.5 px-4 py-5">
                <div className="flex justify-center pb-2">
                  <span className="rounded-md bg-panel/90 px-2 py-0.5 text-[10px] text-muted-foreground uppercase">Today</span>
                </div>
                <Bubble time="09:41">Are we still on for the gallery opening tonight? 🎨</Bubble>
                <Bubble out time="09:42">Absolutely! I&apos;ll send the tickets now</Bubble>
                <div className="flex justify-end">
                  <div className="flex w-60 items-center gap-3 rounded-lg bg-bubble-out p-2 shadow-sm">
                    <span className="flex size-9 items-center justify-center rounded bg-primary/20 text-primary">
                      <FileText className="size-5" />
                    </span>
                    <span className="flex-1 text-xs">
                      <span className="block font-medium">tickets.pdf</span>
                      <span className="text-bubble-meta">212 KB</span>
                    </span>
                  </div>
                </div>
                <Bubble time="09:44">Perfect, see you at 7! 🙌</Bubble>
                <Bubble out time="09:44">Sent from Gmail, delivered like a chat ✨</Bubble>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t bg-panel py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-center text-3xl font-semibold tracking-tight">Everything you expect from a messenger</h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-xl border bg-background p-6">
                  <f.icon className="size-6 text-primary" />
                  <h3 className="mt-4 font-medium">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className="text-center text-3xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              ["Sign in with Google", "Grant ChatIT permission to send and read Gmail on your behalf."],
              ["Start a chat", "Pick a ChatIT user or type any email address — even a group of them."],
              ["Talk", "Your messages go out from your Gmail. Replies show up in the chat, in real time."],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-xl bg-panel p-6 shadow-sm">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-medium">{t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        <div className="flex justify-center gap-6">
          <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
          <Link href="/terms" className="hover:underline">Terms of Service</Link>
        </div>
        <p className="mt-3">© {new Date().getFullYear()} ChatIT</p>
      </footer>
    </div>
  );
}
