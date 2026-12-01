import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Finds a ChatIT user by their exact 7-character ChatIT ID. Emails are never exposed. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const q = (request.nextUrl.searchParams.get("q") ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (q.length !== 7) return json({ users: [] });

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("id, chatit_id, full_name, avatar_url, about")
      .eq("chatit_id", q)
      .not("onboarded_at", "is", null)
      .eq("gmail_connected", true)
      .neq("id", user.id)
      .limit(1);
    if (error) throw error;
    return json({ users: data ?? [] });
  } catch (e) {
    return handleError(e);
  }
}
