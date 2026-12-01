import { type NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyRanEddieToken } from "@/lib/server/raneddie-id";
import { handleError, HttpError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

function placeholderEmail(clerkUserId: string) {
  return `${clerkUserId.toLowerCase().replace(/[^a-z0-9_]/g, "")}@users.chatit.raneddie.com`;
}

/**
 * Exchanges a RanEddie ID session token for a ChatIT session.
 * First visit creates the ChatIT account (and its 7-character ChatIT ID).
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { token?: string; name?: string | null; imageUrl?: string | null };
    if (!body.token) throw new HttpError(400, "Missing RanEddie ID token");
    const clerkUserId = await verifyRanEddieToken(body.token, request.nextUrl.origin);

    const admin = createAdminClient();
    let { data: profile } = await admin
      .from("profiles")
      .select("id, onboarded_at, gmail_connected")
      .eq("clerk_user_id", clerkUserId)
      .maybeSingle();

    if (!profile) {
      const name = (body.name ?? "").trim().slice(0, 60) || null;
      const { data: created, error } = await admin.auth.admin.createUser({
        email: placeholderEmail(clerkUserId),
        email_confirm: true,
        user_metadata: { full_name: name, avatar_url: body.imageUrl ?? null, clerk_user_id: clerkUserId },
      });
      if (error || !created.user) throw error ?? new Error("Could not create account");
      const { data: linked, error: linkError } = await admin
        .from("profiles")
        .update({ clerk_user_id: clerkUserId })
        .eq("id", created.user.id)
        .select("id, onboarded_at, gmail_connected")
        .single();
      if (linkError) throw linkError;
      profile = linked;
    }

    const { data: authUser, error: userError } = await admin.auth.admin.getUserById(profile.id);
    if (userError || !authUser.user?.email) throw userError ?? new Error("Account has no login email");

    const { data: link, error: linkErr } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email: authUser.user.email,
    });
    if (linkErr || !link.properties?.hashed_token) throw linkErr ?? new Error("Could not start session");

    const supabase = await createClient();
    const { error: otpError } = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: link.properties.hashed_token,
    });
    if (otpError) throw otpError;

    const ready = Boolean(profile.onboarded_at && profile.gmail_connected);
    return json({ next: ready ? "/chat" : "/setup" });
  } catch (e) {
    return handleError(e);
  }
}
