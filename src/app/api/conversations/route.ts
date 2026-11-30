import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { EMAIL_RE, handleError, HttpError, json, normalizeEmail } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Creates (or reopens) a 1:1 chat, or creates a group chat. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as { emails?: string[]; title?: string; group?: boolean };
    const emails = [...new Set((body.emails ?? []).map(normalizeEmail))].filter((e) => e && e !== user.email);
    const invalid = emails.filter((e) => !EMAIL_RE.test(e));
    if (invalid.length) throw new HttpError(400, `Invalid email: ${invalid.join(", ")}`);
    if (!emails.length) throw new HttpError(400, "Add at least one other person");
    if (emails.length > 50) throw new HttpError(400, "Groups can have up to 50 people");

    const isGroup = Boolean(body.group) || emails.length > 1;
    const title = (body.title ?? "").trim();
    if (isGroup && (!title || title.length > 60)) throw new HttpError(400, "Group name must be 1–60 characters");

    const admin = createAdminClient();
    const { data: profiles } = await admin
      .from("profiles")
      .select("id, email, full_name")
      .in("email", [user.email, ...emails]);
    const byEmail = new Map((profiles ?? []).map((p) => [String(p.email).toLowerCase(), p]));
    const me = byEmail.get(user.email);
    const nameOf = (email: string) => byEmail.get(email)?.full_name || email.split("@")[0];

    if (!isGroup) {
      const other = emails[0];
      const directKey = [user.email, other].sort().join("|");
      const { data: existing } = await admin.from("conversations").select("id").eq("direct_key", directKey).maybeSingle();
      if (existing) {
        await admin
          .from("conversation_participants")
          .update({ hidden: false, archived: false })
          .eq("conversation_id", existing.id)
          .eq("email", user.email);
        return json({ id: existing.id, created: false });
      }

      const { data: conv, error } = await admin
        .from("conversations")
        .insert({
          is_group: false,
          direct_key: directKey,
          created_by: user.id,
          email_subject: `GoDraw chat: ${me?.full_name || user.email} & ${nameOf(other)}`,
        })
        .select("id")
        .single();
      if (error) {
        // Lost a race with the other person creating the same chat.
        const { data: raced } = await admin.from("conversations").select("id").eq("direct_key", directKey).maybeSingle();
        if (raced) return json({ id: raced.id, created: false });
        throw error;
      }

      const { error: pError } = await admin.from("conversation_participants").insert([
        { conversation_id: conv.id, email: user.email, user_id: user.id, display_name: me?.full_name, role: "admin" },
        {
          conversation_id: conv.id,
          email: other,
          user_id: byEmail.get(other)?.id ?? null,
          display_name: nameOf(other),
          role: "member",
          // Don't surface an empty chat to the other person until a message arrives.
          hidden: true,
        },
      ]);
      if (pError) throw pError;
      return json({ id: conv.id, created: true });
    }

    const { data: conv, error } = await admin
      .from("conversations")
      .insert({ is_group: true, title, created_by: user.id, email_subject: `GoDraw group: ${title}` })
      .select("id")
      .single();
    if (error) throw error;

    const { error: pError } = await admin.from("conversation_participants").insert([
      { conversation_id: conv.id, email: user.email, user_id: user.id, display_name: me?.full_name, role: "admin" },
      ...emails.map((email) => ({
        conversation_id: conv.id,
        email,
        user_id: byEmail.get(email)?.id ?? null,
        display_name: nameOf(email),
        role: "member",
      })),
    ]);
    if (pError) throw pError;

    await admin.from("messages").insert({
      conversation_id: conv.id,
      sender_id: user.id,
      sender_email: user.email,
      sender_name: me?.full_name,
      kind: "system",
      body: `${me?.full_name || user.email} created the group "${title}"`,
      status: "sent",
    });

    return json({ id: conv.id, created: true });
  } catch (e) {
    return handleError(e);
  }
}
