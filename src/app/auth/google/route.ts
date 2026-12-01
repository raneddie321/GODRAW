import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

import { GOOGLE_SCOPES } from "@/lib/constants";

export const dynamic = "force-dynamic";

/** Connects the signed-in ChatIT account to a Gmail mailbox (Google OAuth, offline access). */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(new URL("/setup?error=google_config", origin));

  const next = searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/chat";
  const state = randomBytes(24).toString("base64url");
  const nonce = randomBytes(24).toString("base64url");

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${origin}/auth/google/callback`,
    response_type: "code",
    scope: GOOGLE_SCOPES,
    access_type: "offline",
    prompt: "consent select_account",
    include_granted_scopes: "true",
    state,
    nonce: createHash("sha256").update(nonce).digest("hex"),
  }).toString();

  const res = NextResponse.redirect(url);
  const opts = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/auth/google", maxAge: 600 };
  res.cookies.set("g_state", state, opts);
  res.cookies.set("g_next", safeNext, opts);
  return res;
}
