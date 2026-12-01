import { AuthShell } from "@/components/auth-shell";
import { RanEddieLogin } from "./raneddie-login";

export const metadata = { title: "Sign in — ChatIT" };

const ERRORS: Record<string, string> = {
  session: "Your session expired. Please sign in again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? (ERRORS[params.error] ?? "Sign-in failed. Please try again.") : null;
  return (
    <AuthShell>
      <RanEddieLogin initialError={error} />
    </AuthShell>
  );
}
