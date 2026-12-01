import { redirect } from "next/navigation";

import { AuthShell } from "@/components/auth-shell";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { SetupWizard } from "./setup-wizard";

export const metadata = { title: "Set up ChatIT" };

const ERRORS: Record<string, string> = {
  gmail_permission:
    "ChatIT needs permission to send and read Gmail to deliver your messages. Connect again and keep every checkbox ticked on Google's screen.",
  gmail_taken: "That Gmail address is already connected to another ChatIT account.",
  google_cancelled: "Google connection was cancelled.",
  google_expired: "The Google connection took too long. Please try again.",
  google_failed: "Google connection failed. Please try again.",
  google_config: "Google sign-in isn't configured on this server yet.",
};

export default async function SetupPage({ searchParams }: PageProps<"/setup">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", data.user.id).single<Profile>();
  if (!profile) redirect("/login?error=session");

  const params = await searchParams;
  const code = typeof params.error === "string" ? params.error : null;
  const detail = typeof params.detail === "string" ? params.detail : null;
  if (profile.onboarded_at && profile.gmail_connected && !code) redirect("/chat");

  return (
    <AuthShell wide>
      <SetupWizard
        profile={profile}
        error={code ? `${ERRORS[code] ?? "Something went wrong."}${detail ? ` (${detail})` : ""}` : null}
      />
    </AuthShell>
  );
}
