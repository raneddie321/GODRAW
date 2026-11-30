import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { getTokenRow } from "@/lib/server/google";
import { decrypt } from "@/lib/server/crypto";
import { handleError, HttpError, json } from "@/lib/server/http";
import { DEFAULT_SETTINGS, type UserSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    const admin = createAdminClient();
    const { data: profile, error } = await admin.from("profiles").select("*").eq("id", user.id).single();
    if (error) throw error;
    const tokens = await getTokenRow(user.id);
    return json({
      profile: { ...profile, settings: { ...DEFAULT_SETTINGS, ...(profile.settings ?? {}) } },
      gmail: {
        connected: Boolean(profile.gmail_connected && tokens?.refresh_token),
        lastSyncedAt: tokens?.last_synced_at ?? null,
        error: tokens?.sync_error ?? null,
      },
    });
  } catch (e) {
    return handleError(e);
  }
}

const SETTING_KEYS: (keyof UserSettings)[] = [
  "theme",
  "enterToSend",
  "sounds",
  "desktopNotifications",
  "readReceipts",
  "archiveChatEmails",
];

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as { full_name?: string; about?: string; settings?: UserSettings };
    const admin = createAdminClient();
    const update: Record<string, unknown> = {};

    if (body.full_name !== undefined) {
      const name = String(body.full_name).trim();
      if (!name || name.length > 60) throw new HttpError(400, "Name must be 1–60 characters");
      update.full_name = name;
    }
    if (body.about !== undefined) {
      const about = String(body.about).trim();
      if (about.length > 140) throw new HttpError(400, "About must be at most 140 characters");
      update.about = about;
    }
    if (body.settings) {
      const { data: current } = await admin.from("profiles").select("settings").eq("id", user.id).single();
      const merged: Record<string, unknown> = { ...(current?.settings ?? {}) };
      for (const key of SETTING_KEYS) {
        const value = body.settings[key];
        if (value === undefined) continue;
        if (key === "theme") {
          if (!["system", "light", "dark"].includes(String(value))) throw new HttpError(400, "Invalid theme");
        } else if (typeof value !== "boolean") {
          throw new HttpError(400, `Invalid value for ${key}`);
        }
        merged[key] = value;
      }
      update.settings = merged;
    }

    const { data, error } = await admin.from("profiles").update(update).eq("id", user.id).select("*").single();
    if (error) throw error;
    return json({ profile: { ...data, settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) } } });
  } catch (e) {
    return handleError(e);
  }
}

/** Deletes the account: revokes Google access and removes the user (their sent messages stay in chats). */
export async function DELETE() {
  try {
    const user = await requireUser();
    const admin = createAdminClient();
    const tokens = await getTokenRow(user.id);
    const token = decrypt(tokens?.refresh_token) ?? decrypt(tokens?.access_token);
    if (token) {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST" }).catch(
        () => undefined,
      );
    }
    const { data: avatars } = await admin.storage.from("avatars").list(user.id);
    if (avatars?.length) await admin.storage.from("avatars").remove(avatars.map((a) => `${user.id}/${a.name}`));
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}
