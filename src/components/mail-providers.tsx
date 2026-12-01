"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { connectGoogle } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-6" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Glyph({ letter, className }: { letter: string; className: string }) {
  return (
    <span className={cn("flex size-6 items-center justify-center rounded-md text-xs font-bold text-white", className)} aria-hidden>
      {letter}
    </span>
  );
}

type Props = { connectedEmail?: string | null; connected?: boolean; next?: string; compact?: boolean };

/** Mail provider picker: Google works today, Outlook and Yahoo are announced. */
export function MailProviders({ connectedEmail, connected, next = "/chat", compact }: Props) {
  const [loading, setLoading] = useState(false);
  const rows: { key: string; name: string; icon: React.ReactNode; soon?: boolean }[] = [
    { key: "google", name: "Google", icon: <GoogleG /> },
    { key: "outlook", name: "Outlook", icon: <Glyph letter="O" className="bg-[#0a64c8]" />, soon: true },
    { key: "yahoo", name: "Yahoo Mail", icon: <Glyph letter="Y!" className="bg-[#5f01d1]" />, soon: true },
  ];
  return (
    <div className={cn("space-y-2.5", compact && "space-y-2")}>
      {rows.map((r) => {
        const isGoogle = r.key === "google";
        const isConnected = isGoogle && connected;
        return (
          <div
            key={r.key}
            className={cn(
              "flex items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-colors",
              r.soon && "opacity-60",
              isConnected && "border-primary/40 bg-primary/5",
            )}
          >
            {r.icon}
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{r.name}</div>
              {isConnected && connectedEmail ? (
                <div className="flex items-center gap-1 truncate text-xs text-primary">
                  <CheckCircle2 className="size-3.5 shrink-0" /> {connectedEmail}
                </div>
              ) : r.soon ? (
                <div className="text-xs text-muted-foreground">Coming soon</div>
              ) : (
                <div className="text-xs text-muted-foreground">Gmail and Google Workspace</div>
              )}
            </div>
            {r.soon ? (
              <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-muted-foreground">Soon</span>
            ) : (
              <Button
                size="sm"
                variant={isConnected ? "outline" : "default"}
                disabled={loading}
                onClick={() => {
                  setLoading(true);
                  connectGoogle(next);
                }}
              >
                {loading ? <Loader2 className="animate-spin" /> : null}
                {isConnected ? "Reconnect" : "Connect"}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
