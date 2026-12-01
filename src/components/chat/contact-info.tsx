"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, BellOff, Check, Eraser, FileText, Pencil, Trash2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { createClient } from "@/lib/supabase/client";
import type { Attachment, ConversationSummary } from "@/lib/types";
import { useChat } from "./store";
import { ChatitIdBadge, formatChatitId } from "@/components/chatit-id-badge";
import { UserAvatar } from "./user-avatar";
import { conversationAvatar, conversationTitle, fileSize, lastSeen, otherParticipants, participantName } from "./format";
import { updateConversation } from "./actions";
import { getSignedUrl, useSignedUrl } from "./signed-url";
import { ConfirmDialog } from "./confirm-dialog";

function MediaThumb({ a }: { a: Attachment }) {
  const url = useSignedUrl(a.storage_path);
  return (
    <button
      type="button"
      onClick={async () => {
        const u = await getSignedUrl(a.storage_path, a.file_name);
        if (u) window.open(u, "_blank", "noopener");
      }}
      className="aspect-square cursor-pointer overflow-hidden rounded-md bg-secondary"
    >
      {url ? <img src={url} alt={a.file_name} className="size-full object-cover" loading="lazy" /> : null}
    </button>
  );
}

export function ContactInfo({ c }: { c: ConversationSummary }) {
  const me = useChat((s) => s.me)!;
  const online = useChat((s) => s.online);
  const setInfoOpen = useChat((s) => s.setInfoOpen);
  const router = useRouter();
  const [media, setMedia] = useState<Attachment[]>([]);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(c.title ?? "");
  const [confirm, setConfirm] = useState<null | "clear" | "delete">(null);

  const others = otherParticipants(c, me);
  const direct = !c.is_group ? others[0] : undefined;
  const name = conversationTitle(c, me);
  const myRole = c.participants.find((p) => p.email.toLowerCase() === me.email.toLowerCase())?.role;

  useEffect(() => {
    let q = createClient()
      .from("attachments")
      .select("*")
      .eq("conversation_id", c.id)
      .order("created_at", { ascending: false })
      .limit(30);
    if (c.cleared_at) q = q.gt("created_at", c.cleared_at);
    q.then(({ data }) => setMedia((data ?? []) as Attachment[]));
  }, [c.id, c.cleared_at]);

  const images = media.filter((m) => m.mime_type.startsWith("image/"));
  const docs = media.filter((m) => !m.mime_type.startsWith("image/"));

  return (
    <aside className="absolute inset-0 z-30 flex w-full flex-col border-l bg-background lg:static lg:w-[380px] lg:shrink-0">
      <header className="flex h-16 shrink-0 items-center gap-4 bg-panel-header px-4">
        <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setInfoOpen(false)} aria-label="Close">
          <X className="size-5" />
        </Button>
        <h2 className="font-medium">{c.is_group ? "Group info" : "Contact info"}</h2>
      </header>
      <div className="thin-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto pb-8">
        <section className="flex flex-col items-center bg-panel px-6 py-7 text-center">
          <UserAvatar
            name={name}
            seed={c.is_group ? c.id : direct?.chatit_id ?? c.id}
            src={conversationAvatar(c, me)}
            group={c.is_group}
            className="size-40 text-4xl"
          />
          {editing ? (
            <div className="mt-4 flex w-full items-center gap-2 border-b-2 border-primary">
              <input
                autoFocus
                value={title}
                maxLength={60}
                onChange={(e) => setTitle(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-1 text-center text-xl outline-none"
              />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  if (title.trim()) void updateConversation(c.id, { title: title.trim() });
                  setEditing(false);
                }}
                aria-label="Save group name"
              >
                <Check />
              </Button>
            </div>
          ) : (
            <h3 className="mt-4 flex items-center gap-2 text-2xl">
              {name}
              {c.is_group && myRole === "admin" ? (
                <Button variant="ghost" size="icon-sm" className="text-muted-foreground" onClick={() => setEditing(true)} aria-label="Rename group">
                  <Pencil />
                </Button>
              ) : null}
            </h3>
          )}
          <p className="mt-1 text-muted-foreground">
            {c.is_group ? `Group · ${c.participants.length} members` : null}
          </p>
          {direct?.chatit_id ? <ChatitIdBadge id={direct.chatit_id} className="mt-3" /> : null}
          {direct ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {!direct.user_id
                ? "This account was deleted"
                : online[direct.user_id]
                  ? "online"
                  : lastSeen(direct.last_seen_at)}
            </p>
          ) : null}
        </section>

        {direct?.about ? (
          <section className="bg-panel px-6 py-4">
            <div className="text-sm text-muted-foreground">About</div>
            <div className="mt-1">{direct.about}</div>
          </section>
        ) : null}

        <section className="bg-panel px-6 py-4">
          <div className="mb-3 text-sm text-muted-foreground">Media and docs</div>
          {images.length === 0 && docs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No media shared yet</p>
          ) : null}
          {images.length ? (
            <div className="grid grid-cols-3 gap-1.5">
              {images.slice(0, 9).map((a) => (
                <MediaThumb key={a.id} a={a} />
              ))}
            </div>
          ) : null}
          {docs.length ? (
            <div className="mt-3 space-y-1">
              {docs.slice(0, 8).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={async () => {
                    const u = await getSignedUrl(a.storage_path, a.file_name);
                    if (u) window.open(u, "_blank", "noopener");
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 rounded-md p-2 text-left hover:bg-hover"
                >
                  <FileText className="size-5 text-primary" />
                  <span className="min-w-0 flex-1 truncate text-sm">{a.file_name}</span>
                  <span className="text-xs text-muted-foreground">{fileSize(a.size_bytes)}</span>
                </button>
              ))}
            </div>
          ) : null}
        </section>

        {c.is_group ? (
          <section className="bg-panel py-2">
            <div className="px-6 py-2 text-sm text-muted-foreground">{c.participants.length} members</div>
            {c.participants.map((p) => {
              const isMe = p.email.toLowerCase() === me.email.toLowerCase();
              return (
                <div key={p.email} className="flex items-center gap-3 px-6 py-2">
                  <UserAvatar
                    name={participantName(p)}
                    seed={p.chatit_id ?? p.email}
                    src={p.avatar_url}
                    online={Boolean(p.user_id && online[p.user_id])}
                    className="size-10"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{isMe ? "You" : participantName(p)}</div>
                    <div className="flex items-center gap-1 truncate text-sm text-muted-foreground">
                      
                      {p.user_id ? p.about || (p.chatit_id ? formatChatitId(p.chatit_id) : "") : "Deleted account"}
                    </div>
                  </div>
                  {p.role === "admin" ? (
                    <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[11px] text-primary">Admin</span>
                  ) : null}
                </div>
              );
            })}
          </section>
        ) : null}

        <section className="bg-panel py-2">
          <label className="flex cursor-pointer items-center gap-5 px-6 py-3">
            <BellOff className="size-5 text-muted-foreground" />
            <span className="flex-1">Mute notifications</span>
            <Switch checked={c.muted} onCheckedChange={(v) => void updateConversation(c.id, { muted: v })} />
          </label>
          <button
            type="button"
            onClick={() => void updateConversation(c.id, { archived: !c.archived })}
            className="flex w-full cursor-pointer items-center gap-5 px-6 py-3 text-left hover:bg-hover"
          >
            <Archive className="size-5 text-muted-foreground" /> {c.archived ? "Unarchive chat" : "Archive chat"}
          </button>
          <button
            type="button"
            onClick={() => setConfirm("clear")}
            className="flex w-full cursor-pointer items-center gap-5 px-6 py-3 text-left text-destructive hover:bg-hover"
          >
            <Eraser className="size-5" /> Clear chat
          </button>
          <button
            type="button"
            onClick={() => setConfirm("delete")}
            className="flex w-full cursor-pointer items-center gap-5 px-6 py-3 text-left text-destructive hover:bg-hover"
          >
            <Trash2 className="size-5" /> Delete chat
          </button>
        </section>
      </div>
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "clear" ? "Clear this chat?" : "Delete this chat?"}
        description="This only affects your view. Emails in Gmail are not affected."
        confirmLabel={confirm === "clear" ? "Clear chat" : "Delete chat"}
        destructive
        onConfirm={() => {
          if (confirm === "clear") void updateConversation(c.id, { clear: true });
          if (confirm === "delete") {
            void updateConversation(c.id, { delete: true });
            setInfoOpen(false);
            router.push("/chat");
          }
          setConfirm(null);
        }}
      />
    </aside>
  );
}
