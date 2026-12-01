"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

export function formatChatitId(id: string) {
  return id.length === 7 ? `${id.slice(0, 3)}-${id.slice(3)}` : id;
}

/**
 * A ChatIT ID drawn as a postage stamp (perforated edge, postal-code style digits).
 * Tapping it copies the ID.
 */
export function ChatitIdBadge({ id, size = "md", className }: { id: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast.success("ChatIT ID copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the ID");
    }
  };
  const Icon = copied ? Check : Copy;

  if (size === "sm") {
    return (
      <button
        type="button"
        onClick={() => void copy()}
        title="Copy ChatIT ID"
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-stamp px-2 py-0.5 font-mono text-xs font-semibold tracking-[0.12em] text-stamp-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          className,
        )}
      >
        {formatChatitId(id)}
        <Icon className="size-3 opacity-70" />
      </button>
    );
  }

  const lg = size === "lg";
  return (
    <button
      type="button"
      onClick={() => void copy()}
      title="Copy ChatIT ID"
      className={cn(
        "group relative inline-flex cursor-pointer rotate-[-1.5deg] drop-shadow-[0_6px_14px_rgba(27,26,51,0.18)] transition-transform hover:rotate-0 focus-visible:outline-none",
        className,
      )}
    >
      <span className={cn("stamp flex", lg && "[--perf:7px]")}>
        <span className={cn("block", lg ? "p-4" : "p-2.5")}>
        <span
          className={cn(
            "block rounded-sm border-2 border-stamp-ink/70 border-dashed text-left",
            lg ? "px-5 py-3" : "px-3 py-1.5",
          )}
        >
          <span className={cn("block font-display font-semibold text-stamp-ink/70", lg ? "text-sm" : "text-[10px] leading-3")}>
            ChatIT ID
          </span>
          <span
            className={cn(
              "mt-0.5 flex items-center gap-2 font-mono font-semibold tracking-[0.14em] text-stamp-ink",
              lg ? "text-4xl sm:text-5xl" : "text-base",
            )}
          >
            {formatChatitId(id)}
            <Icon className={cn("shrink-0 opacity-50 transition-opacity group-hover:opacity-100", lg ? "size-6" : "size-3.5")} />
          </span>
        </span>
        </span>
      </span>
    </button>
  );
}
