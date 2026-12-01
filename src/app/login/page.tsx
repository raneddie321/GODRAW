import Link from "next/link";
import { AlertTriangle, CheckCircle2, Lock } from "lucide-react";

import { Logo } from "@/components/logo";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { isPublicEnvConfigured } from "@/lib/env";

export const metadata = { title: "Sign in — ChatIT" };

const ERRORS: Record<string, string> = {
  gmail_permission:
    "ChatIT needs permission to read and send Gmail to deliver your messages. Please sign in again and keep the Gmail checkbox ticked on Google's consent screen.",
  oauth: "Google sign-in was cancelled or failed.",
  exchange: "We couldn't complete sign-in. Please try again.",
  missing_code: "The sign-in link was incomplete. Please try again.",
  no_provider_token:
    "Google didn't return a Gmail access token. Make sure the Google provider is enabled in Supabase and try again.",
  token_store: "Signed in, but we couldn't store your Gmail connection. The server may be missing configuration.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : null;
  const detail = typeof params.detail === "string" ? params.detail : null;
  const configured = isPublicEnvConfigured();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="h-56 w-full bg-primary/90" />
      <main className="-mt-40 flex flex-1 items-start justify-center px-4 pb-12">
        <div className="w-full max-w-4xl overflow-hidden rounded-xl bg-panel shadow-xl">
          <div className="grid md:grid-cols-[1.1fr_1fr]">
            <div className="space-y-6 p-8 sm:p-12">
              <Link href="/" className="flex items-center gap-3">
                <Logo className="size-11" />
                <span className="text-2xl font-semibold tracking-tight">ChatIT</span>
              </Link>
              <div>
                <h1 className="text-2xl font-light sm:text-3xl">Sign in to start chatting</h1>
                <p className="mt-3 text-muted-foreground">
                  Use your Google account. ChatIT delivers your messages through your own Gmail, so you can chat with
                  anyone who has an email address.
                </p>
              </div>

              {!configured ? (
                <div className="flex gap-3 rounded-lg bg-amber-100 p-4 text-sm text-amber-950 dark:bg-amber-500/15 dark:text-amber-100">
                  <AlertTriangle className="size-5 shrink-0" />
                  <p>
                    This deployment isn&apos;t configured yet: the Supabase environment variables are missing. Follow
                    the setup guide (SETUP.md) and redeploy.
                  </p>
                </div>
              ) : null}

              {error ? (
                <div className="flex gap-3 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
                  <AlertTriangle className="size-5 shrink-0" />
                  <div>
                    <p>{ERRORS[error] ?? "Sign-in failed. Please try again."}</p>
                    {detail ? <p className="mt-1 opacity-80">{detail}</p> : null}
                  </div>
                </div>
              ) : null}

              <GoogleSignInButton className="w-full" />

              <p className="flex items-start gap-2 text-xs text-muted-foreground">
                <Lock className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  By continuing you agree to our{" "}
                  <Link href="/terms" className="underline">
                    Terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/privacy" className="underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </p>
            </div>
            <div className="space-y-5 border-t bg-panel-header p-8 sm:p-12 md:border-t-0 md:border-l">
              <h2 className="font-medium">What ChatIT asks Google for</h2>
              <ul className="space-y-4 text-sm">
                {[
                  ["Your name, email and profile photo", "To create your ChatIT profile."],
                  ["Send email on your behalf", "Every chat message is delivered as an email from your Gmail address."],
                  [
                    "Read and organise email",
                    "To show replies in your chats and file chat emails under a “ChatIT” label. Other email is ignored.",
                  ],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>
                      <span className="block font-medium">{t}</span>
                      <span className="text-muted-foreground">{d}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">
                ChatIT never deletes your email and you can revoke access at any time from Settings or your Google
                Account.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
