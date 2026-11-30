import { cn } from "@/lib/utils";

/** GoDraw mark: a speech bubble with an envelope fold. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-10", className)} aria-hidden="true">
      <defs>
        <linearGradient id="gd-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <path
        d="M32 4C16.5 4 4 15.6 4 30c0 6.4 2.5 12.3 6.6 16.8L8 60l13.4-5.6C24.7 55.5 28.3 56 32 56c15.5 0 28-11.6 28-26S47.5 4 32 4Z"
        fill="url(#gd-g)"
      />
      <rect x="17" y="20" width="30" height="21" rx="4" fill="#fff" />
      <path d="M18.5 22.5 32 32l13.5-9.5" fill="none" stroke="#0d9488" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
