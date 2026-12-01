"use client";

import { createClient } from "@/lib/supabase/client";
import { RANEDDIE_ID_URL } from "@/lib/env";

/** Connect (or reconnect) the Gmail mailbox used to deliver messages. */
export function connectGoogle(next = "/chat") {
  window.location.assign(`/auth/google?next=${encodeURIComponent(next)}`);
}

/** RanEddie ID hosted sign-in, returning to ChatIT afterwards. */
export function raneddieSignInUrl(returnTo: string) {
  return `${RANEDDIE_ID_URL}/sign-in?redirect_url=${encodeURIComponent(returnTo)}`;
}

type ClerkLike = { signOut: (opts?: { redirectUrl?: string }) => Promise<unknown> } | null | undefined;

/** Signs out of ChatIT, and of RanEddie ID too when `clerk` is given. */
export async function signOut(clerk?: ClerkLike) {
  await createClient().auth.signOut();
  if (clerk) {
    try {
      await clerk.signOut({ redirectUrl: "/login?signedOut=1" });
      return;
    } catch {
      /* fall through */
    }
  }
  window.location.assign("/login?signedOut=1");
}
