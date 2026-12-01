import { type NextRequest } from "next/server";

import { requireUser } from "@/lib/server/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { handleError, HttpError, json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/** Creates (or reopens) a 1:1 chat, or creates a group chat, between ChatIT users (by ChatIT ID). */
export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    const body = (await request.json()) as { chatitIds?: string[]; title?: string; group?: boolean };
    const ids = [
      ...new Set((body.chatitIds ?? []).map((id) => String(id).trim().toUpperCase().replace(/[^A-Z0-9]/g, ""))),
    ].filter(Boolean);
    if (!ids.length) throw new HttpError(400, "Add at least one person by their ChatIT ID");
    if (ids.length > 50) throw new HttpError(400, "Groups can have up to 50 people");

    const lookup = createAdminClient();
    const { data: found } = await lookup
      .from("profiles")
      .select("id, email, chatit_id, onboarded_at, gmail_connected")
      .in("chatit_id", ids);
    const usable = (found ?? []).filter((p) => p.onboarded_at && p.gmail_connected && p.id !== user.id);
    const missing = ids.filter((id) => !usable.some((p) => p.chatit_id === id));
    if (missing.length) throw new HttpError(400, `No ChatIT user with ID ${missing.join(", ")}`);
    const emails = usable.map((p) => String(p.email).toLowerCase());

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
    const nameOf = (email: string) => byEmail.get(email)?.full_name || "ChatIT user";

    if (!isGroup) {
      const other = emails[0];
      const directKey = [user.email, other].sort().join("|");
      const { data: existing } = await admin.from("conversations").select("id").eq("direct_key", directKey).maybeSingle();
      if (existing) {
        // Repair the chat if a participant row went missing (e.g. after an account was removed).
        await admin.from("conversation_participants").upsert(
          [
            { conversation_id: existing.id, email: user.email, user_id: user.id, display_name: me?.full_name, role: "admin", hidden: false },
            {
              conversation_id: existing.id,
              email: other,
              user_id: byEmail.get(other)?.id ?? null,
              display_name: nameOf(other),
              role: "member",
              hidden: true,
            },
          ],
          { onConflict: "conversation_id,email", ignoreDuplicates: true },
        );
        await admin
          .from("conversation_participants")
          .update({ hidden: false, archived: false, user_id: user.id })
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
          email_subject: `ChatIT: ${me?.full_name || "Chat"} & ${nameOf(other)}`,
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
        { conversation_id: conv.id, email: user.email, user_id: user.id, display_name: me?.full_name, role: "admin", hidden: false },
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
      if (pError) {
        await admin.from("conversations").delete().eq("id", conv.id);
        throw pError;
      }
      return json({ id: conv.id, created: true });
    }

    const { data: conv, error } = await admin
      .from("conversations")
      .insert({ is_group: true, title, created_by: user.id, email_subject: `ChatIT group: ${title}` })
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
    if (pError) {
      await admin.from("conversations").delete().eq("id", conv.id);
      throw pError;
    }

    await admin.from("messages").insert({
      conversation_id: conv.id,
      sender_id: user.id,
      sender_email: user.email,
      sender_name: me?.full_name,
      kind: "system",
      body: `${me?.full_name || "Someone"} created the group "${title}"`,
      status: "sent",
    });

    return json({ id: conv.id, created: true });
  } catch (e) {
    return handleError(e);
  }
}
