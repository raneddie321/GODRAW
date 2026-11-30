import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json } from "@/lib/server/http";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "No file uploaded");
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(file.type)) throw new HttpError(400, "Use a PNG, JPG, WEBP or GIF image");
    if (file.size > 4 * 1024 * 1024) throw new HttpError(400, "Image must be under 4 MB");

    const admin = createAdminClient();
    const ext = file.type.split("/")[1].replace("jpeg", "jpg");
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await admin.storage
      .from("avatars")
      .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type, upsert: true });
    if (error) throw error;

    const { data: existing } = await admin.storage.from("avatars").list(user.id);
    const stale = (existing ?? []).map((o) => `${user.id}/${o.name}`).filter((p) => p !== path);
    if (stale.length) await admin.storage.from("avatars").remove(stale);

    const url = admin.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    const { data, error: updateError } = await admin
      .from("profiles")
      .update({ avatar_url: url })
      .eq("id", user.id)
      .select("avatar_url")
      .single();
    if (updateError) throw updateError;
    return json({ avatar_url: data.avatar_url });
  } catch (e) {
    return handleError(e);
  }
}
