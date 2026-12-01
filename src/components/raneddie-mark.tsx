import { cn } from "@/lib/utils";

/** Neutral "RE" monogram used on RanEddie ID buttons. */
export function RanEddieMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-zinc-900 to-zinc-700 text-[10px] font-bold tracking-tight text-white dark:from-white dark:to-zinc-300 dark:text-zinc-900",
        className,
      )}
    >
      RE
    </span>
  );
}
