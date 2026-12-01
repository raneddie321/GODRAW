"use client";

import { memo, type ReactNode } from "react";
import { ChevronDown, Copy, Download, FileText, Mail, Reply, RotateCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { Attachment, Message } from "@/lib/types";
import { bubbleTime, colorFor, fileSize } from "./format";
import { getSignedUrl, useSignedUrl } from "./signed-url";
import { Ticks, type TickState } from "./ticks";
import { VoicePlayer } from "./voice";

export type BubbleProps = {
  m: Message;
  mine: boolean;
  first: boolean;
  showSender: boolean;
  senderLabel: string;
  tick: TickState | null;
  quoted: { name: string; text: string; mine: boolean; color: string } | null;
  highlighted: boolean;
  onReply: (m: Message) => void;
  onDelete: (m: Message) => void;
  onRetry: (m: Message) => void;
  onOpenImage: (src: { path?: string; url?: string; name: string }) => void;
  onJumpTo: (id: string) => void;
};

const URL_RE = /(https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]])/g;
const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*\s*){1,3}$/u;

function Linkified({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_RE)) {
    const i = match.index ?? 0;
    if (i > last) parts.push(text.slice(last, i));
    parts.push(
      <a key={i} href={match[0]} target="_blank" rel="noopener noreferrer" className="underline decoration-current/40 underline-offset-2 hover:decoration-current">
        {match[0]}
      </a>,
    );
    last = i + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

function ImageTile({
  att,
  local,
  onOpen,
  className,
}: {
  att?: Attachment;
  local?: { url: string; name: string };
  onOpen: BubbleProps["onOpenImage"];
  className?: string;
}) {
  const signed = useSignedUrl(att?.storage_path);
  const src = local?.url ?? signed;
  const name = att?.file_name ?? local?.name ?? "image";
  return (
    <button
      type="button"
      onClick={() => onOpen({ path: att?.storage_path, url: src ?? undefined, name })}
      className={cn("relative block cursor-pointer overflow-hidden rounded-md bg-current/8", className)}
    >
      {src ? (
        <img src={src} alt={name} className="h-full max-h-80 w-full object-cover" loading="lazy" />
      ) : (
        <div className="h-48 w-full animate-pulse" />
      )}
    </button>
  );
}

function FileCard({ att, local }: { att?: Attachment; local?: { name: string; size: number; type: string } }) {
  const name = att?.file_name ?? local?.name ?? "file";
  const size = att?.size_bytes ?? local?.size ?? 0;
  const ext = name.includes(".") ? name.split(".").pop()!.toUpperCase().slice(0, 4) : "FILE";
  const download = async () => {
    if (!att) return;
    const url = await getSignedUrl(att.storage_path, att.file_name);
    if (url) window.open(url, "_blank", "noopener");
    else toast.error("Could not get a download link");
  };
  return (
    <button
      type="button"
      onClick={() => void download()}
      disabled={!att}
      className="flex w-full min-w-56 cursor-pointer items-center gap-3 rounded-md bg-current/8 p-2.5 text-left"
    >
      <span className="relative flex size-10 shrink-0 items-center justify-center rounded bg-primary/15 text-primary">
        <FileText className="size-6" />
        <span className="absolute -bottom-1 rounded bg-primary px-1 text-[8px] font-bold text-primary-foreground">{ext}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className="block text-xs opacity-70">{fileSize(size)}</span>
      </span>
      {att ? <Download className="size-5 shrink-0 opacity-70" /> : null}
    </button>
  );
}

function MessageBubbleImpl(p: BubbleProps) {
  const { m, mine } = p;

  if (m.kind === "system") {
    return (
      <div className="my-2 flex justify-center">
        <span className="rounded-full border bg-panel px-3.5 py-1.5 text-center text-xs text-muted-foreground">{m.body}</span>
      </div>
    );
  }

  const deleted = Boolean(m.deleted_at);
  const images = (m.attachments ?? []).filter((a) => a.mime_type.startsWith("image/"));
  const isAudio = (t: string) => t.startsWith("audio/");
  const audios = (m.attachments ?? []).filter((a) => isAudio(a.mime_type));
  const files = (m.attachments ?? []).filter((a) => !a.mime_type.startsWith("image/") && !isAudio(a.mime_type));
  const localImages = !m.attachments?.length ? (m.localFiles ?? []).filter((f) => f.type.startsWith("image/")) : [];
  const localAudios = !m.attachments?.length ? (m.localFiles ?? []).filter((f) => isAudio(f.type)) : [];
  const localFiles = !m.attachments?.length ? (m.localFiles ?? []).filter((f) => !f.type.startsWith("image/") && !isAudio(f.type)) : [];
  const imageCount = images.length + localImages.length;
  const emojiOnly = !deleted && !imageCount && !files.length && EMOJI_ONLY.test(m.body.trim());
  const onlyMedia = !deleted && imageCount > 0 && !m.body && !files.length && !localFiles.length && !p.quoted;

  const meta = (
    <span
      className={cn(
        "ml-2 inline-flex translate-y-1 items-center gap-1 float-right text-[11px] leading-none whitespace-nowrap",
        mine ? "text-bubble-out-foreground/60" : "text-bubble-meta",
        onlyMedia && "absolute right-2 bottom-2 rounded-full bg-black/45 px-1.5 py-1 text-white translate-y-0",
      )}
    >
      {m.source === "email" && !mine ? <Mail className="size-3" aria-label="Received by email" /> : null}
      {bubbleTime(m.created_at)}
      {mine && p.tick ? <Ticks state={p.tick} className={onlyMedia ? "text-white" : undefined} /> : null}
    </span>
  );

  return (
    <div
      id={`msg-${m.id}`}
      className={cn("group flex px-[4%] md:px-[6%]", mine ? "justify-end" : "justify-start", p.first ? "mt-2.5" : "mt-0.5")}
    >
      <div
        className={cn(
          "relative max-w-[85%] rounded-[20px] px-3 pt-2 pb-2.5 text-[15px] leading-[1.4] sm:max-w-[62%]",
          mine
            ? "bg-bubble-out text-bubble-out-foreground"
            : "border border-border/70 bg-bubble-in text-bubble-in-foreground shadow-[0_1px_2px_rgba(27,26,51,0.04)]",
          !p.first && (mine ? "rounded-tr-md" : "rounded-tl-md"),
          onlyMedia && "p-1",
          p.highlighted && "ring-2 ring-primary ring-offset-2 ring-offset-transparent",
        )}
      >
        {!deleted ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "absolute top-1 right-1 z-10 flex size-6 cursor-pointer items-center justify-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 data-[state=open]:opacity-100",
                mine ? "bg-bubble-out" : "bg-bubble-in",
                onlyMedia && "bg-black/40 text-white",
              )}
              aria-label="Message options"
            >
              <ChevronDown className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align={mine ? "end" : "start"}>
              <DropdownMenuItem onSelect={() => p.onReply(m)}>
                <Reply /> Reply
              </DropdownMenuItem>
              {m.body ? (
                <DropdownMenuItem
                  onSelect={() => {
                    void navigator.clipboard.writeText(m.body);
                    toast.success("Copied");
                  }}
                >
                  <Copy /> Copy
                </DropdownMenuItem>
              ) : null}
              {(m.attachments ?? []).map((a) => (
                <DropdownMenuItem
                  key={a.id}
                  onSelect={async () => {
                    const url = await getSignedUrl(a.storage_path, a.file_name);
                    if (url) window.open(url, "_blank", "noopener");
                  }}
                >
                  <Download /> <span className="max-w-48 truncate">Download {a.file_name}</span>
                </DropdownMenuItem>
              ))}
              {mine && m.status === "failed" ? (
                <DropdownMenuItem onSelect={() => p.onRetry(m)}>
                  <RotateCw /> Retry sending
                </DropdownMenuItem>
              ) : null}
              {mine ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => p.onDelete(m)}>
                    <Trash2 /> Delete for everyone
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}

        {p.showSender && !mine ? (
          <div className="mb-0.5 truncate px-0.5 text-[13px] font-medium" style={{ color: colorFor(m.sender_email) }}>
            {p.senderLabel}
          </div>
        ) : null}

        {p.quoted && !deleted ? (
          <button
            type="button"
            onClick={() => m.reply_to_id && p.onJumpTo(m.reply_to_id)}
            className="mb-1 flex w-full cursor-pointer overflow-hidden rounded-xl bg-current/8 text-left text-[13px]"
          >
            <span className="w-1 shrink-0" style={{ backgroundColor: p.quoted.color }} />
            <span className="min-w-0 px-2 py-1.5">
              <span className="block font-medium" style={{ color: p.quoted.color }}>
                {p.quoted.mine ? "You" : p.quoted.name}
              </span>
              <span className="line-clamp-2 opacity-80">{p.quoted.text}</span>
            </span>
          </button>
        ) : null}

        {deleted ? (
          <div className="flex items-center gap-1.5 italic opacity-70">
            🚫 {mine ? "You deleted this message" : "This message was deleted"}
            {meta}
          </div>
        ) : (
          <>
            {imageCount > 0 ? (
              <div className={cn("mb-1 grid gap-1", imageCount > 1 && "grid-cols-2", !onlyMedia && "-mx-1 -mt-0.5")}>
                {images.map((a) => (
                  <ImageTile key={a.id} att={a} onOpen={p.onOpenImage} className={imageCount > 1 ? "aspect-square" : "max-w-80"} />
                ))}
                {localImages.map((f) => (
                  <ImageTile key={f.url} local={f} onOpen={p.onOpenImage} className={cn(imageCount > 1 ? "aspect-square" : "max-w-80", "opacity-70")} />
                ))}
              </div>
            ) : null}
            {audios.map((a) => (
              <VoicePlayer key={a.id} path={a.storage_path} mine={mine} />
            ))}
            {localAudios.map((f) => (
              <VoicePlayer key={f.url} url={f.url} mine={mine} />
            ))}
            {files.length || localFiles.length ? (
              <div className="mb-1 space-y-1">
                {files.map((a) => (
                  <FileCard key={a.id} att={a} />
                ))}
                {localFiles.map((f) => (
                  <FileCard key={f.url} local={f} />
                ))}
              </div>
            ) : null}
            {m.body ? (
              <div className={cn("px-0.5 break-words whitespace-pre-wrap", emojiOnly && "text-4xl leading-tight")}>
                <Linkified text={m.body} />
                {meta}
              </div>
            ) : onlyMedia ? (
              meta
            ) : (
              <div className="h-3">{meta}</div>
            )}
            {mine && m.status === "failed" ? (
              <button
                type="button"
                onClick={() => p.onRetry(m)}
                className="mt-1 flex cursor-pointer items-center gap-1 text-xs font-medium text-destructive"
                title={m.error ?? undefined}
              >
                <RotateCw className="size-3" /> Not delivered — tap to retry
              </button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

export const MessageBubble = memo(MessageBubbleImpl);
