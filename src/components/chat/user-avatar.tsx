"use client";

import { Users } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { colorFor, initials } from "./format";

export function UserAvatar({
  name,
  seed,
  src,
  className,
  group,
  online,
}: {
  name: string;
  seed: string;
  src?: string | null;
  className?: string;
  group?: boolean;
  online?: boolean;
}) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <Avatar className="size-full">
        {src ? <AvatarImage src={src} alt={name} referrerPolicy="no-referrer" /> : null}
        <AvatarFallback
          className="text-white font-medium"
          style={{ backgroundColor: colorFor(seed), fontSize: "calc(0.38em + 0.4rem)" }}
        >
          {group ? <Users className="size-1/2" /> : initials(name)}
        </AvatarFallback>
      </Avatar>
      {online ? (
        <span className="absolute right-0 bottom-0 size-[28%] min-h-2.5 min-w-2.5 rounded-full border-2 border-panel bg-unread" />
      ) : null}
    </span>
  );
}
