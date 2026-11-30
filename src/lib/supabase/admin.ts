import "server-only";

import { createClient } from "@supabase/supabase-js";

import { SUPABASE_URL, serverEnv } from "@/lib/env";

/** Service-role client. Bypasses RLS — only use after verifying the caller. */
export function createAdminClient() {
  const { SUPABASE_SERVICE_ROLE_KEY } = serverEnv();
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
