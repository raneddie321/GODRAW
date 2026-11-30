"use client";

import { createClient } from "@/lib/supabase/client";
import { GOOGLE_SCOPES } from "@/lib/constants";

/** Starts Google sign-in through Supabase Auth, requesting Gmail access and a refresh token. */
export async function signInWithGoogle(next = "/chat") {
  const supabase = createClient();
  const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      scopes: GOOGLE_SCOPES,
      queryParams: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
    },
  });
  if (error) throw error;
}

export async function signOut() {
  await createClient().auth.signOut();
  window.location.href = "/login";
}
