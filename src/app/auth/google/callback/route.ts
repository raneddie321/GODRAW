import { NextResponse, type NextRequest } from "next/server";
import { decodeJwt } from "jose";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveGoogleTokens } from "@/lib/server/google";
import { GMAIL_SEND_CAPABLE_SCOPES } from "@/lib/constants";

export const dynamic = "force-dynamic";

function back(origin: string, path: string, error?: string, detail?: string) {
  const url = new URL(path, origin);
  if (error) url.searchParams.set("error", error);
  if (detail) url.searchParams.set("detail", detail.slice(0, 300));
  const res = NextResponse.redirect(url);
  for (const name of ["g_state", "g_next"]) res.cookies.set(name, "", { path: "/auth/google", maxAge: 0 });
  return res;
}

/** Google → here: store the Gmail tokens on the signed-in ChatIT account. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return back(origin, "/login");
  const userId = auth.user.id;

  const oauthError = searchParams.get("error");
  if (oauthError) return back(origin, "/setup", "google_cancelled", oauthError);

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  if (!code || !state || state !== request.cookies.get("g_state")?.value) {
    return back(origin, "/setup", "google_expired");
  }
  const next = request.cookies.get("g_next")?.value ?? "/chat";

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: `${origin}/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  const tokens = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    refresh_token?: string;
    id_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
    error_description?: string;
  };
  if (!tokenRes.ok || !tokens.access_token || !tokens.id_token) {
    return back(origin, "/setup", "google_failed", tokens.error_description || tokens.error);
  }
  if (!(tokens.scope ?? "").split(" ").some((s) => GMAIL_SEND_CAPABLE_SCOPES.includes(s))) return back(origin, "/setup", "gmail_permission");

  // The ID token comes straight from Google's token endpoint over TLS, so its claims can be read directly.
  const claims = decodeJwt(tokens.id_token) as { email?: string; email_verified?: boolean };
  const gmail = claims.email?.toLowerCase();
  if (!gmail || claims.email_verified === false) return back(origin, "/setup", "google_failed", "Google did not return a verified email");

  const admin = createAdminClient();
  const { data: owner } = await admin.from("profiles").select("id").eq("email", gmail).maybeSingle();
  if (owner && owner.id !== userId) return back(origin, "/setup", "gmail_taken");

  const { data: current } = await admin.from("profiles").select("email, onboarded_at").eq("id", userId).single();
  const changed = current?.email?.toLowerCase() !== gmail;

  if (changed) {
    const { error } = await admin.auth.admin.updateUserById(userId, { email: gmail, email_confirm: true });
    if (error) return back(origin, "/setup", "google_failed", error.message);
    await admin.from("conversation_participants").update({ email: gmail }).eq("user_id", userId);
    // A different mailbox: start its sync and label fresh.
    await admin.from("google_tokens").update({ gmail_history_id: null, gmail_label_id: null }).eq("user_id", userId);
  }

  try {
    await saveGoogleTokens(userId, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresInSec: tokens.expires_in,
      scope: tokens.scope,
    });
  } catch (e) {
    return back(origin, "/setup", "google_failed", e instanceof Error ? e.message : undefined);
  }

  await admin
    .from("profiles")
    .update({
      email: gmail,
      mail_provider: "gmail",
      gmail_connected: true,
      onboarded_at: current?.onboarded_at ?? new Date().toISOString(),
    })
    .eq("id", userId);

  return back(origin, next);
}
