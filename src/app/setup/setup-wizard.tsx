"use client";

import { useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Camera, Loader2, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChatitIdBadge } from "@/components/chatit-id-badge";
import { MailProviders } from "@/components/mail-providers";
import { UserAvatar } from "@/components/chat/user-avatar";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/types";

const STEPS = ["Your ID", "Profile", "Email"] as const;

export function SetupWizard({ profile, error }: { profile: Profile; error: string | null }) {
  const hasName = Boolean(profile.full_name && !profile.full_name.startsWith("user_"));
  const [step, setStep] = useState(error ? 2 : 0);
  const [name, setName] = useState(hasName ? profile.full_name! : "");
  const [about, setAbout] = useState(profile.about ?? "");
  const [avatar, setAvatar] = useState(profile.avatar_url);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/me/avatar", { method: "POST", body: form });
      const data = (await res.json()) as { avatar_url?: string; error?: string };
      if (!res.ok || !data.avatar_url) throw new Error(data.error ?? "Upload failed");
      setAvatar(data.avatar_url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const saveProfile = async () => {
    if (!name.trim()) return toast.error("Please enter your name");
    setSaving(true);
    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name.trim(), about: about.trim() }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save");
      setStep(2);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress */}
      <ol className="flex items-center gap-2">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                i < step && "bg-primary text-primary-foreground",
                i === step && "bg-primary/15 text-primary ring-2 ring-primary",
                i > step && "bg-secondary text-muted-foreground",
              )}
            >
              {i + 1}
            </span>
            <span className={cn("hidden text-sm sm:inline", i === step ? "font-medium" : "text-muted-foreground")}>{label}</span>
            {i < STEPS.length - 1 ? <span className={cn("h-px flex-1", i < step ? "bg-primary" : "bg-border")} /> : null}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <div className="space-y-6 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/15 text-primary">
            <Sparkles className="size-7" />
          </span>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">This is your ChatIT ID</h1>
            <p className="text-muted-foreground">
              Share it with friends so they can find you. You can always see it in Settings.
            </p>
          </div>
          <ChatitIdBadge id={profile.chatit_id} size="lg" />
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3" /> Your email address is never shown to other people.
          </p>
          <Button size="lg" className="h-12 w-full" onClick={() => setStep(1)}>
            Continue <ArrowRight />
          </Button>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">Set up your profile</h1>
            <p className="text-muted-foreground">This is how you appear to the people you chat with.</p>
          </div>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="group relative cursor-pointer rounded-full"
              aria-label="Choose profile photo"
            >
              <UserAvatar name={name || "You"} seed={profile.chatit_id} src={avatar} className="size-28 text-3xl" />
              <span className="absolute right-0 bottom-0 flex size-9 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground shadow">
                {uploading ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
              </span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Display name</Label>
            <Input id="name" value={name} maxLength={60} autoFocus placeholder="Your name" onChange={(e) => setName(e.target.value)} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="about">About <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="about" value={about} maxLength={140} rows={2} placeholder="Available" onChange={(e) => setAbout(e.target.value)} />
            <p className="text-right text-xs text-muted-foreground">{140 - about.length}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" size="lg" onClick={() => setStep(0)}>
              <ArrowLeft /> Back
            </Button>
            <Button size="lg" className="flex-1" disabled={saving || !name.trim()} onClick={() => void saveProfile()}>
              {saving ? <Loader2 className="animate-spin" /> : null} Continue <ArrowRight />
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">Connect your email</h1>
            <p className="text-muted-foreground">
              ChatIT delivers your messages through your own mailbox. Pick the account to send from.
            </p>
          </div>
          {error ? (
            <div className="flex gap-3 rounded-xl bg-destructive/10 p-4 text-sm text-destructive">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p className="break-words">{error}</p>
            </div>
          ) : null}
          <MailProviders connected={profile.gmail_connected} next="/chat" />
          <p className="text-center text-xs text-muted-foreground">
            ChatIT only reads chat emails and never deletes mail. You can disconnect anytime.
          </p>
          <Button variant="ghost" onClick={() => setStep(1)}>
            <ArrowLeft /> Back
          </Button>
        </div>
      ) : null}
    </div>
  );
}
