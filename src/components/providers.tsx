"use client";

import { ThemeProvider } from "next-themes";
import { ClerkProvider } from "@clerk/react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CLERK_PUBLISHABLE_KEY, RANEDDIE_ID_URL } from "@/lib/env";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      signInUrl={`${RANEDDIE_ID_URL}/sign-in`}
      signUpUrl={`${RANEDDIE_ID_URL}/sign-up`}
      afterSignOutUrl="/login?signedOut=1"
    >
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <TooltipProvider>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </TooltipProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}
