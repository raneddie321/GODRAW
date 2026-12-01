"use client";

import { createClient } from "@/lib/supabase/client";

/** Starts Google sign-in (direct OAuth with Gmail access; see /auth/google). */
export async function signInWithGoogle(next = "/chat") {
  window.location.assign(`/auth/google?next=${encodeURIComponent(next)}`);
}

export async function signOut() {
  await createClient().auth.signOut();
  window.location.href = "/login";
}
