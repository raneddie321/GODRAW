import { AlertCircle, Check, CheckCheck, Clock3 } from "lucide-react";

import { cn } from "@/lib/utils";

export type TickState = "sending" | "failed" | "sent" | "delivered" | "read";

export function Ticks({ state, className }: { state: TickState; className?: string }) {
  if (state === "sending") return <Clock3 className={cn("size-3.5", className)} aria-label="Sending" />;
  if (state === "failed") return <AlertCircle className={cn("size-3.5 text-destructive", className)} aria-label="Failed" />;
  if (state === "sent") return <Check className={cn("size-4", className)} aria-label="Sent" />;
  return (
    <CheckCheck
      className={cn("size-4", state === "read" && "text-tick-read", className)}
      aria-label={state === "read" ? "Read" : "Delivered"}
    />
  );
}
