import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { decrypt, encrypt } from "@/lib/server/crypto";
import { HttpError } from "@/lib/server/http";
import { serverEnv } from "@/lib/env";
import { GMAIL_SEND_CAPABLE_SCOPES } from "@/lib/constants";

type TokenRow = {
  user_id: string;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  scope: string | null;
  gmail_history_id: string | null;
  gmail_label_id: string | null;
  last_synced_at: string | null;
  sync_error: string | null;
};

export async function fetchTokenScopes(accessToken: string): Promise<string[]> {
  const res = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`);
  if (!res.ok) return [];
  const info = (await res.json()) as { scope?: string };
  return (info.scope ?? "").split(" ").filter(Boolean);
}

export async function saveGoogleTokens(
  userId: string,
  tokens: { accessToken: string; refreshToken?: string | null; expiresInSec?: number; scope?: string },
) {
  const admin = createAdminClient();
  const row: Record<string, unknown> = {
    user_id: userId,
    access_token: encrypt(tokens.accessToken),
    expires_at: new Date(Date.now() + (tokens.expiresInSec ?? 3300) * 1000).toISOString(),
    scope: tokens.scope ?? null,
    sync_error: null,
  };
  if (tokens.refreshToken) row.refresh_token = encrypt(tokens.refreshToken);
  const { error } = await admin.from("google_tokens").upsert(row, { onConflict: "user_id" });
  if (error) throw error;
  await admin.from("profiles").update({ gmail_connected: true }).eq("id", userId);
}

async function refreshAccessToken(refreshToken: string) {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = serverEnv();
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const body = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    scope?: string;
    error?: string;
    error_description?: string;
  };
  if (!res.ok || !body.access_token) {
    const err = new Error(body.error_description || body.error || `Token refresh failed (${res.status})`);
    (err as Error & { code?: string }).code = body.error;
    throw err;
  }
  return body as { access_token: string; expires_in: number; scope?: string };
}

export async function getTokenRow(userId: string): Promise<TokenRow | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("google_tokens").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data as TokenRow | null;
}

async function markDisconnected(userId: string, reason: string) {
  const admin = createAdminClient();
  await admin.from("profiles").update({ gmail_connected: false }).eq("id", userId);
  await admin.from("google_tokens").update({ sync_error: reason }).eq("user_id", userId);
}

/** Returns a valid Gmail access token for the user, refreshing it when needed. */
export async function getGmailAccessToken(userId: string): Promise<string> {
  const row = await getTokenRow(userId);
  const access = decrypt(row?.access_token);
  const refresh = decrypt(row?.refresh_token);

  if (!row || (!access && !refresh)) {
    throw new HttpError(409, "Gmail is not connected. Please sign in again.", "gmail_not_connected");
  }
  if (row.scope && !GMAIL_SEND_CAPABLE_SCOPES.some((s) => row.scope!.includes(s))) {
    throw new HttpError(409, "Gmail permission was not granted. Please sign in again.", "gmail_scope_missing");
  }

  const expiresAt = row.expires_at ? new Date(row.expires_at).getTime() : 0;
  if (access && expiresAt - Date.now() > 90_000) return access;

  if (!refresh) {
    await markDisconnected(userId, "missing_refresh_token");
    throw new HttpError(409, "Your Gmail session expired. Please sign in again.", "gmail_not_connected");
  }

  try {
    const fresh = await refreshAccessToken(refresh);
    await saveGoogleTokens(userId, {
      accessToken: fresh.access_token,
      expiresInSec: fresh.expires_in,
      scope: fresh.scope ?? row.scope ?? undefined,
    });
    return fresh.access_token;
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === "invalid_grant" || code === "unauthorized_client") {
      await markDisconnected(userId, code);
      throw new HttpError(409, "Gmail access was revoked or expired. Please sign in again.", "gmail_not_connected");
    }
    throw e;
  }
}
