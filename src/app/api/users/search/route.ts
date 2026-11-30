import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Finds registered users by email or name so people can start chats. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireUser();
    const q = (request.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
    if (q.length < 3) return json({ users: [] });
    const pattern = q.replace(/[%_\\,()]/g, "");
    if (!pattern) return json({ users: [] });

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .select("id, email, full_name, avatar_url, about")
      .or(`email.ilike.${pattern}%,full_name.ilike.%${pattern}%`)
      .neq("id", user.id)
      .limit(8);
    if (error) throw error;
    return json({ users: data ?? [] });
  } catch (e) {
    return handleError(e);
  }
}
