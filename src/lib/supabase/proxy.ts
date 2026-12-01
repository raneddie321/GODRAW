import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { CANONICAL_HOST, SUPABASE_ANON_KEY, SUPABASE_URL, isPublicEnvConfigured } from "@/lib/env";

/** Refreshes the Supabase auth cookie on every request and guards /chat. */
export async function updateSession(request: NextRequest) {
  // One official address: the old vercel.app production URL forwards to chatit.raneddie.com
  // (RanEddie ID sign-in only works on raneddie.com subdomains).
  if (request.nextUrl.hostname === "godraw-messenger.vercel.app") {
    const url = request.nextUrl.clone();
    url.host = CANONICAL_HOST;
    url.protocol = "https:";
    url.port = "";
    return NextResponse.redirect(url, 308);
  }

  let response = NextResponse.next({ request });
  if (!isPublicEnvConfigured()) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const path = request.nextUrl.pathname;

  if (!isSignedIn && (path.startsWith("/chat") || path.startsWith("/setup"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (isSignedIn && path === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/chat";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}
