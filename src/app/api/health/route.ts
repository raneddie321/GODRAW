import { envStatus } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Setup checker: reports which env vars are present (never their values) and DB reachability. */
export async function GET() {
  const env = envStatus();
  let database: "ok" | "error" | "unconfigured" = "unconfigured";
  let databaseError: string | undefined;
  if (env.SUPABASE_SERVICE_ROLE_KEY && env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const { error } = await createAdminClient().from("profiles").select("id", { count: "exact", head: true });
      database = error ? "error" : "ok";
      databaseError = error?.message;
    } catch (e) {
      database = "error";
      databaseError = e instanceof Error ? e.message : String(e);
    }
  }
  const ready = Object.entries(env).every(([k, v]) => v || k === "NEXT_PUBLIC_SITE_URL") && database === "ok";
  return json({ ready, env, database, databaseError });
}
