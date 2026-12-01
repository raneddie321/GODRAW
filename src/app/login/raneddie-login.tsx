"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth, useClerk, useUser } from "@clerk/react";
import { AlertTriangle, ArrowRight, Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RanEddieMark } from "@/components/raneddie-mark";
import { raneddieSignInUrl } from "@/lib/auth-client";
import { CANONICAL_HOST } from "@/lib/env";

export function RanEddieLogin({ initialError }: { initialError: string | null }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const clerk = useClerk();
  const [state, setState] = useState<"idle" | "connecting" | "error">(initialError ? "error" : "idle");
  const [error, setError] = useState<string | null>(initialError);
  const href = raneddieSignInUrl(`https://${CANONICAL_HOST}/login`);
  const [slow, setSlow] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, []);

  const exchange = useCallback(async () => {
    setState("connecting");
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("RanEddie ID did not return a session. Please sign in again.");
      const res = await fetch("/api/auth/raneddie", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          name: user?.fullName || user?.firstName || user?.username || null,
          imageUrl: user?.hasImage ? user.imageUrl : null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { next?: string; error?: string };
      if (!res.ok || !data.next) throw new Error(data.error ?? `Sign-in failed (${res.status})`);
      window.location.assign(data.next);
    } catch (e) {
      setState("error");
      setError(e instanceof Error ? e.message : "Sign-in failed");
      started.current = false;
    }
  }, [getToken, user]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || started.current || initialError) return;
    started.current = true;
    const t = setTimeout(() => void exchange(), 0);
    return () => clearTimeout(t);
  }, [isLoaded, isSignedIn, exchange, initialError]);

  const signedInName = user?.fullName || user?.primaryEmailAddress?.emailAddress;

  return (
    <div className="space-y-7">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-[28px] leading-tight font-bold tracking-tight sm:text-3xl">Welcome to ChatIT</h1>
        <p className="text-muted-foreground">Sign in with your RanEddie ID to continue.</p>
      </div>

      {error ? (
        <div className="flex gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p className="break-words">{error}</p>
        </div>
      ) : null}

      {state === "connecting" ? (
        <div className="flex flex-col items-center gap-3 py-4 text-sm text-muted-foreground">
          <Loader2 className="size-7 animate-spin text-primary" />
          Signing you in{signedInName ? ` as ${signedInName}` : ""}…
        </div>
      ) : isLoaded && isSignedIn ? (
        <div className="space-y-3">
          <Button size="lg" className="h-12 w-full text-[15px]" onClick={() => void exchange()}>
            Continue as {signedInName ?? "your RanEddie ID"} <ArrowRight />
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => void clerk.signOut({ redirectUrl: "/login" })}>
            Use a different RanEddie ID
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <Button asChild size="lg" variant="outline" className="h-12 w-full gap-3 text-[15px]">
            <a
              href={href}
              onClick={(e) => {
                e.preventDefault();
                window.location.assign(raneddieSignInUrl(`${window.location.origin}/login`));
              }}
            >
              <RanEddieMark />
              Continue with RanEddie ID
            </a>
          </Button>
          {!isLoaded && !slow ? (
            <p className="text-center text-xs text-muted-foreground">Checking for an existing RanEddie ID session…</p>
          ) : null}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-xl bg-secondary/70 p-4 text-sm text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          One account for every RanEddie app. After signing in you get your own ChatIT ID, set up your profile and
          connect the mailbox ChatIT delivers your messages through.
        </p>
      </div>
    </div>
  );
}
