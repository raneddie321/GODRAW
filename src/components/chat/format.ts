import { format, isThisWeek, isToday, isYesterday } from "date-fns";

import type { ConversationSummary, Participant, Profile } from "@/lib/types";

export function chatListTime(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isToday(d)) return format(d, "HH:mm");
  if (isYesterday(d)) return "Yesterday";
  if (isThisWeek(d, { weekStartsOn: 1 })) return format(d, "EEEE");
  return format(d, "dd/MM/yyyy");
}

export function bubbleTime(iso: string) {
  return format(new Date(iso), "HH:mm");
}

export function daySeparator(iso: string) {
  const d = new Date(iso);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  if (isThisWeek(d, { weekStartsOn: 1 })) return format(d, "EEEE");
  return format(d, "d MMMM yyyy");
}

export function lastSeen(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isToday(d)) return `last seen today at ${format(d, "HH:mm")}`;
  if (isYesterday(d)) return `last seen yesterday at ${format(d, "HH:mm")}`;
  return `last seen ${format(d, "d MMM")} at ${format(d, "HH:mm")}`;
}

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function participantName(p: Pick<Participant, "full_name" | "email">) {
  return p.full_name || "ChatIT user";
}

export function otherParticipants(c: ConversationSummary, me: Profile | null) {
  return c.participants.filter((p) => p.email.toLowerCase() !== me?.email.toLowerCase());
}

export function conversationTitle(c: ConversationSummary, me: Profile | null) {
  if (c.is_group) return c.title || "Group";
  const other = otherParticipants(c, me)[0];
  return other ? participantName(other) : "Just you";
}

export function conversationAvatar(c: ConversationSummary, me: Profile | null) {
  if (c.is_group) return c.avatar_url;
  return otherParticipants(c, me)[0]?.avatar_url ?? null;
}

const COLORS = [
  "#e17076", "#7bc862", "#e5ca77", "#65aadd", "#a695e7", "#ee7aae", "#6ec9cb", "#faa774",
];

export function colorFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function initials(name: string) {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

export function kindLabel(kind: string) {
  if (kind === "image") return "📷 Photo";
  if (kind === "audio") return "🎤 Voice message";
  return "📎 File";
}
