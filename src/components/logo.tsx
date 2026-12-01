import { cn } from "@/lib/utils";

/** ChatIT mark: an ultramarine envelope tile with a stamp in the corner. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-10", className)} aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#2E3BDB" />
      <path d="M14 22.5c0-2.5 2-4.5 4.5-4.5h27c2.5 0 4.5 2 4.5 4.5v19c0 2.5-2 4.5-4.5 4.5H26l-8 6v-6h0.5c-2.5 0-4.5-2-4.5-4.5z" fill="#fff" />
      <path d="M16.5 21.5 32 33l15.5-11.5" fill="none" stroke="#2E3BDB" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="42" y="8" width="13" height="13" rx="2.5" fill="#F2C230" stroke="#2E3BDB" strokeWidth="2" />
    </svg>
  );
}
