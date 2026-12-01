import { redirect } from "next/navigation";

import { ChatApp } from "@/components/chat/chat-app";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "ChatIT" };

export default async function ChatLayout() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("onboarded_at").eq("id", data.user.id).maybeSingle();
  if (!profile?.onboarded_at) redirect("/setup");
  return <ChatApp />;
}
