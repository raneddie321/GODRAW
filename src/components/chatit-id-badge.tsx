"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export function formatChatitId(id: string) {
  return id.length === 7 ? `${id.slice(0, 3)}-${id.slice(3)}` : id;
}

/** Shows a ChatIT ID in a readable "ABC-DEFG" form with a copy button. */
export function ChatitIdBadge({ id, size = "md", className }: { id: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast.success("ChatIT ID copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy");
    }
  };
  return (
    <button
      type="button"
      onClick={() => void copy()}
      title="Copy ChatIT ID"
      className={cn(
        "group inline-flex cursor-pointer items-center gap-2 rounded-xl border border-primary/25 bg-primary/8 font-mono font-semibold tracking-[0.18em] text-primary transition-colors hover:bg-primary/15",
        size === "sm" && "px-2 py-0.5 text-xs",
        size === "md" && "px-3 py-1.5 text-sm",
        size === "lg" && "px-5 py-3 text-3xl sm:text-4xl",
        className,
      )}
    >
      {formatChatitId(id)}
      {copied ? (
        <Check className={cn("shrink-0", size === "lg" ? "size-6" : "size-3.5")} />
      ) : (
        <Copy className={cn("shrink-0 opacity-60 group-hover:opacity-100", size === "lg" ? "size-6" : "size-3.5")} />
      )}
    </button>
  );
}
