import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { fetchTokenScopes, saveGoogleTokens } from "@/lib/server/google";
import { GMAIL_SCOPE } from "@/lib/constants";

export const dynamic = "force-dynamic";

function loginRedirect(origin: string, error: string, detail?: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("error", error);
  if (detail) url.searchParams.set("detail", detail.slice(0, 300));
  return NextResponse.redirect(url);
}

/**
 * Google → Supabase Auth → here. Exchanges the auth code for a Supabase session
 * and stores the Google access + refresh tokens (encrypted) for Gmail access.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error_description") || searchParams.get("error");
  const next = searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/chat";

  if (oauthError) return loginRedirect(origin, "oauth", oauthError);
  if (!code) return loginRedirect(origin, "missing_code");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.session) return loginRedirect(origin, "exchange", error?.message);

  const { session } = data;
  const providerToken = session.provider_token;
  if (!providerToken) return loginRedirect(origin, "no_provider_token");

  try {
    const scopes = await fetchTokenScopes(providerToken);
    if (!scopes.includes(GMAIL_SCOPE)) {
      return loginRedirect(origin, "gmail_permission");
    }
    await saveGoogleTokens(session.user.id, {
      accessToken: providerToken,
      refreshToken: session.provider_refresh_token,
      expiresInSec: 3300,
      scope: scopes.join(" "),
    });
  } catch (e) {
    return loginRedirect(origin, "token_store", e instanceof Error ? e.message : undefined);
  }

  return NextResponse.redirect(new URL(safeNext, origin));
}
