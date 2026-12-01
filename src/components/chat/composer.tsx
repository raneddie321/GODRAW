"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { FileText, Mic, Paperclip, SendHorizontal, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_SETTINGS, type Message } from "@/lib/types";
import { MAX_ATTACHMENT_BYTES, MAX_FILES_PER_MESSAGE, MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { EmojiPicker } from "./emoji-picker";
import { api, ApiError } from "./api";
import { useChat } from "./store";
import { colorFor, fileSize, kindLabel } from "./format";
import { MAX_VOICE_SECONDS, formatClock, useVoiceRecorder, voiceSupported } from "./voice";
import { runSync } from "./use-chat-data";

export type ComposerHandle = { addFiles: (files: File[]) => void; focus: () => void };

type Pending = { file: File; url: string };

export const Composer = forwardRef<ComposerHandle, { conversationId: string; onTyping: () => void; disabled?: boolean }>(
  function Composer({ conversationId, onTyping, disabled }, ref) {
    const [text, setText] = useState("");
    const [files, setFiles] = useState<Pending[]>([]);
    const textRef = useRef<HTMLTextAreaElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);
    const me = useChat((s) => s.me);
    const replyTo = useChat((s) => s.replyTo[conversationId] ?? null);
    const setReplyTo = useChat((s) => s.setReplyTo);
    const enterToSend = { ...DEFAULT_SETTINGS, ...me?.settings }.enterToSend;

    const addFiles = useCallback((incoming: File[]) => {
      setFiles((current) => {
        const next = [...current];
        for (const file of incoming) {
          if (next.length >= MAX_FILES_PER_MESSAGE) {
            toast.error(`Up to ${MAX_FILES_PER_MESSAGE} files per message`);
            break;
          }
          const total = next.reduce((s, f) => s + f.file.size, 0) + file.size;
          if (total > MAX_ATTACHMENT_BYTES) {
            toast.error("Attachments are limited to 20 MB per message (Gmail limit)");
            break;
          }
          next.push({ file, url: URL.createObjectURL(file) });
        }
        return next;
      });
      textRef.current?.focus();
    }, []);

    useImperativeHandle(ref, () => ({ addFiles, focus: () => textRef.current?.focus() }), [addFiles]);

    // Auto-grow textarea
    useEffect(() => {
      const el = textRef.current;
      if (!el) return;
      el.style.height = "0px";
      el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }, [text]);

    useEffect(() => {
      textRef.current?.focus();
    }, [conversationId, replyTo]);

    const send = async (voice?: File) => {
      const body = voice ? "" : text.trim();
      const pending: Pending[] = voice ? [{ file: voice, url: URL.createObjectURL(voice) }] : files;
      if ((!body && !pending.length) || !me) return;
      if (body.length > MAX_MESSAGE_LENGTH) {
        toast.error("Message is too long");
        return;
      }
      const messageId = crypto.randomUUID();
      const reply = replyTo;
      if (!voice) {
        setText("");
        setFiles([]);
      }
      setReplyTo(conversationId, null);

      const store = useChat.getState();
      const optimistic: Message = {
        id: messageId,
        conversation_id: conversationId,
        sender_id: me.id,
        sender_email: me.email,
        sender_name: me.full_name,
        body,
        kind: !pending.length
          ? "text"
          : pending.every((p) => p.file.type.startsWith("image/"))
            ? "image"
            : pending.length === 1 && pending[0].file.type.startsWith("audio/")
              ? "audio"
              : "file",
        source: "app",
        status: "sending",
        error: null,
        reply_to_id: reply?.id ?? null,
        deleted_at: null,
        created_at: new Date().toISOString(),
        attachments: [],
        localFiles: pending.map((p) => ({ name: p.file.name, type: p.file.type, size: p.file.size, url: p.url })),
      };
      store.upsertMessage(optimistic);

      try {
        let attachments: { path: string; name: string; type: string; size: number }[] = [];
        if (pending.length) {
          const { uploads } = await api<{
            uploads: { path: string; token: string; name: string; size: number; type: string }[];
          }>("/api/uploads", {
            method: "POST",
            json: {
              conversationId,
              messageId,
              files: pending.map((p) => ({ name: p.file.name, size: p.file.size, type: p.file.type })),
            },
          });
          const storage = createClient().storage.from("attachments");
          await Promise.all(
            uploads.map(async (u, i) => {
              const { error } = await storage.uploadToSignedUrl(u.path, u.token, pending[i].file, {
                contentType: u.type,
              });
              if (error) throw new Error(`Upload failed for ${u.name}: ${error.message}`);
            }),
          );
          attachments = uploads.map((u) => ({ path: u.path, name: u.name, type: u.type, size: u.size }));
        }

        const res = await api<{ message: Message; delivered: boolean }>("/api/messages", {
          method: "POST",
          json: { conversationId, messageId, body, replyToId: reply?.id ?? null, attachments },
        });
        useChat.getState().upsertMessage(res.message);
      } catch (e) {
        const data = e instanceof ApiError ? (e.data as { message?: Message }) : undefined;
        if (data?.message) useChat.getState().upsertMessage(data.message);
        else useChat.getState().upsertMessage({ ...optimistic, status: "failed", error: e instanceof Error ? e.message : "Failed" });
        if (e instanceof ApiError && e.code?.startsWith("gmail_")) void runSync();
        toast.error(e instanceof Error ? e.message : "Message not sent");
      }
    };

    const canSend = Boolean(text.trim() || files.length) && !disabled;
    const recorder = useVoiceRecorder(() => void finishRecording());
    const [canRecord, setCanRecord] = useState(false);
    useEffect(() => {
      const t = setTimeout(() => setCanRecord(voiceSupported()), 0);
      return () => clearTimeout(t);
    }, []);

    const startRecording = async () => {
      try {
        await recorder.start();
      } catch (e) {
        const denied = e instanceof DOMException && (e.name === "NotAllowedError" || e.name === "SecurityError");
        toast.error(denied ? "Allow microphone access in your browser to record voice messages" : "Couldn't start recording. Check that a microphone is connected.");
      }
    };

    async function finishRecording() {
      const file = await recorder.stop();
      if (!file) return toast("Hold on a little longer to record a voice message");
      if (file.size > MAX_ATTACHMENT_BYTES) return toast.error("That recording is too large to send");
      void send(file);
    }

    return (
      <div className="shrink-0 border-t bg-panel-header">
        {replyTo ? (
          <div className="flex items-center gap-2 px-4 pt-2">
            <div className="flex min-w-0 flex-1 overflow-hidden rounded-md bg-background/80">
              <span className="w-1 shrink-0" style={{ backgroundColor: colorFor(replyTo.sender_email) }} />
              <div className="min-w-0 px-3 py-2 text-sm">
                <div className="font-medium" style={{ color: colorFor(replyTo.sender_email) }}>
                  {replyTo.sender_email === me?.email ? "You" : replyTo.sender_name || "ChatIT user"}
                </div>
                <div className="truncate text-muted-foreground">
                  {replyTo.body || kindLabel(replyTo.kind)}
                </div>
              </div>
            </div>
            <Button variant="ghost" size="icon-sm" className="rounded-full text-muted-foreground" onClick={() => setReplyTo(conversationId, null)} aria-label="Cancel reply">
              <X />
            </Button>
          </div>
        ) : null}

        {files.length ? (
          <div className="thin-scrollbar flex gap-2 overflow-x-auto px-4 pt-3">
            {files.map((p, i) => (
              <div key={p.url} className="relative shrink-0">
                {p.file.type.startsWith("image/") ? (
                  <img src={p.url} alt={p.file.name} className="size-20 rounded-md object-cover" />
                ) : (
                  <div className="flex size-20 flex-col items-center justify-center gap-1 rounded-md bg-background p-1 text-center">
                    <FileText className="size-6 text-primary" />
                    <span className="line-clamp-2 text-[10px] break-all">{p.file.name}</span>
                    <span className="text-[10px] text-muted-foreground">{fileSize(p.file.size)}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(p.url);
                    setFiles((f) => f.filter((_, j) => j !== i));
                  }}
                  className="absolute -top-1.5 -right-1.5 cursor-pointer rounded-full bg-foreground p-0.5 text-background"
                  aria-label={`Remove ${p.file.name}`}
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {recorder.recording ? (
          <div className="flex items-center gap-2 px-2 py-2 sm:px-4">
            <Button
              variant="ghost"
              size="icon"
              className="size-11 rounded-2xl text-muted-foreground hover:text-destructive"
              onClick={recorder.cancel}
              aria-label="Discard recording"
            >
              <Trash2 className="size-5" />
            </Button>
            <div className="flex h-11 flex-1 items-center gap-3 rounded-2xl border bg-background px-4" role="status" aria-live="polite">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive/60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-destructive" />
              </span>
              <span className="font-mono text-sm tabular-nums">{formatClock(recorder.seconds)}</span>
              <span className="truncate text-sm text-muted-foreground">
                Recording… {recorder.seconds > MAX_VOICE_SECONDS - 30 ? `${Math.ceil(MAX_VOICE_SECONDS - recorder.seconds)}s left` : ""}
              </span>
            </div>
            <Button size="icon" className="size-11 rounded-2xl" onClick={() => void finishRecording()} aria-label="Send voice message">
              <SendHorizontal className="size-5" />
            </Button>
          </div>
        ) : (
        <div className="flex items-end gap-1 px-2 py-2 sm:px-4">
          <EmojiPicker
            onPick={(e) => {
              const el = textRef.current;
              if (!el) return setText((t) => t + e);
              const start = el.selectionStart ?? text.length;
              const end = el.selectionEnd ?? text.length;
              const next = text.slice(0, start) + e + text.slice(end);
              setText(next);
              requestAnimationFrame(() => {
                el.focus();
                el.setSelectionRange(start + e.length, start + e.length);
              });
            }}
          />
          <Button variant="ghost" size="icon" className="rounded-full text-muted-foreground" onClick={() => fileRef.current?.click()} aria-label="Attach files">
            <Paperclip className="size-5" />
          </Button>
          <input
            ref={fileRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <textarea
            ref={textRef}
            rows={1}
            value={text}
            disabled={disabled}
            placeholder={disabled ? "Reconnect Gmail to send messages" : "Type a message"}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value) onTyping();
            }}
            onPaste={(e) => {
              const pasted = Array.from(e.clipboardData.files);
              if (pasted.length) {
                e.preventDefault();
                addFiles(pasted);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && enterToSend) {
                e.preventDefault();
                void send();
              }
            }}
            className="thin-scrollbar max-h-36 min-h-11 flex-1 resize-none rounded-2xl border bg-background px-4 py-3 text-[15px] leading-5 outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary/40 focus:ring-4 focus:ring-primary/10 disabled:opacity-60"
          />
          {!canSend && canRecord && !disabled ? (
            <Button
              size="icon"
              variant="secondary"
              className="size-11 rounded-2xl"
              onClick={() => void startRecording()}
              aria-label="Record voice message"
            >
              <Mic className="size-5" />
            </Button>
          ) : (
            <Button
              size="icon"
              className="size-11 rounded-2xl"
              disabled={!canSend}
              onClick={() => void send()}
              aria-label="Send"
            >
              <SendHorizontal className="size-5" />
            </Button>
          )}
        </div>
        )}
      </div>
    );
  },
);
