import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { saveGoogleTokens } from "@/lib/server/google";
import { GMAIL_SCOPE } from "@/lib/constants";

export const dynamic = "force-dynamic";

function fail(origin: string, error: string, detail?: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", error);
  if (detail) url.searchParams.set("detail", detail.slice(0, 300));
  return NextResponse.redirect(url);
}

/** Google → here: exchange the code, create the Supabase session from the ID token, store Gmail tokens. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const oauthError = searchParams.get("error");
  if (oauthError) return fail(origin, "oauth", oauthError);

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const savedState = request.cookies.get("g_state")?.value;
  const nonce = request.cookies.get("g_nonce")?.value;
  const next = request.cookies.get("g_next")?.value ?? "/chat";
  if (!code || !state || state !== savedState || !nonce) return fail(origin, "exchange", "Sign-in session expired, please try again.");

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
    error_description?: string;
    error?: string;
  };
  if (!tokenRes.ok || !tokens.access_token || !tokens.id_token) {
    return fail(origin, "exchange", tokens.error_description || tokens.error);
  }
  if (!(tokens.scope ?? "").split(" ").includes(GMAIL_SCOPE)) return fail(origin, "gmail_permission");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "google",
    token: tokens.id_token,
    access_token: tokens.access_token,
    nonce,
  });
  if (error || !data.user) return fail(origin, "exchange", error?.message);

  try {
    await saveGoogleTokens(data.user.id, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresInSec: tokens.expires_in,
      scope: tokens.scope,
    });
  } catch (e) {
    return fail(origin, "token_store", e instanceof Error ? e.message : undefined);
  }

  const res = NextResponse.redirect(new URL(next, origin));
  for (const name of ["g_state", "g_nonce", "g_next"]) res.cookies.set(name, "", { path: "/auth/google", maxAge: 0 });
  return res;
}
