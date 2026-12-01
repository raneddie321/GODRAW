"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bell,
  Camera,
  Check,
  ChevronRight,
  ExternalLink,
  Loader2,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  Palette,
  Pencil,
  RefreshCw,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/auth-client";
import { useClerk } from "@clerk/react";
import { ChatitIdBadge, formatChatitId } from "@/components/chatit-id-badge";
import { MailProviders } from "@/components/mail-providers";
import { RanEddieMark } from "@/components/raneddie-mark";
import { RANEDDIE_ID_URL } from "@/lib/env";
import { DEFAULT_SETTINGS, type Profile, type UserSearchResult, type UserSettings } from "@/lib/types";
import { useChat, type Panel } from "./store";
import { UserAvatar } from "./user-avatar";
import { api } from "./api";
import { startConversation } from "./actions";
import { ConversationItem } from "./conversation-item";
import { ConfirmDialog } from "./confirm-dialog";
import { runSync } from "./use-chat-data";
import { chatListTime } from "./format";

const EMAIL_RE = /^[^\s@<>(),;:"[\]]+@[^\s@<>(),;:"[\]]+\.[^\s@<>(),;:"[\]]{2,}$/;

export function SidePanels({ activeId }: { activeId: string | null }) {
  const panel = useChat((s) => s.panel);
  const setPanel = useChat((s) => s.setPanel);
  if (!panel) return null;
  const close = () => setPanel(null);

  const titles: Record<Exclude<Panel, null>, string> = {
    profile: "Profile",
    settings: "Settings",
    "new-chat": "New chat",
    "new-group": "New group",
    archived: "Archived",
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-panel animate-in slide-in-from-left-8 fade-in-0 duration-200">
      <header className="flex h-16 shrink-0 items-center gap-4 bg-primary px-4 text-primary-foreground">
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
          onClick={close}
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </Button>
        <h2 className="text-lg font-semibold">{titles[panel]}</h2>
      </header>
      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        {panel === "profile" && <ProfilePanel />}
        {panel === "settings" && <SettingsPanel />}
        {panel === "new-chat" && <NewChatPanel />}
        {panel === "new-group" && <NewGroupPanel />}
        {panel === "archived" && <ArchivedPanel activeId={activeId} />}
      </div>
    </div>
  );
}

/* ----------------------------- Profile ----------------------------- */

function EditableField({
  label,
  value,
  maxLength,
  placeholder,
  onSave,
}: {
  label: string;
  value: string;
  maxLength: number;
  placeholder?: string;
  onSave: (v: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await onSave(draft.trim());
      setEditing(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-panel px-7 py-4">
      <div className="mb-3 text-sm text-primary">{label}</div>
      {editing ? (
        <div className="flex items-center gap-2 border-b-2 border-primary pb-1">
          <input
            autoFocus
            value={draft}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void save();
              if (e.key === "Escape") {
                setDraft(value);
                setEditing(false);
              }
            }}
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
          />
          <span className="text-xs text-muted-foreground">{maxLength - draft.length}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => void save()} disabled={saving} aria-label="Save">
            {saving ? <Loader2 className="animate-spin" /> : <Check />}
          </Button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[15px] break-words">{value || <span className="text-muted-foreground">{placeholder}</span>}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
            aria-label={`Edit ${label}`}
          >
            <Pencil />
          </Button>
        </div>
      )}
    </div>
  );
}

async function patchMe(body: { full_name?: string; about?: string; settings?: UserSettings }) {
  const res = await api<{ profile: Profile }>("/api/me", { method: "PATCH", json: body });
  useChat.getState().setMe(res.profile);
  return res.profile;
}

function ProfilePanel() {
  const me = useChat((s) => s.me);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  if (!me) return null;

  const upload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await api<{ avatar_url: string }>("/api/me/avatar", { method: "POST", body: form });
      useChat.getState().setMe({ ...me, avatar_url: res.avatar_url });
      toast.success("Profile photo updated");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3 bg-background pb-6">
      <div className="flex flex-col items-center gap-4 bg-panel py-8">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="group relative size-44 cursor-pointer overflow-hidden rounded-full"
          aria-label="Change profile photo"
        >
          <UserAvatar name={me.full_name || "You"} seed={me.chatit_id} src={me.avatar_url} className="size-44 text-5xl" />
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-xs font-medium tracking-wide text-white uppercase opacity-0 transition-opacity group-hover:opacity-100">
            {uploading ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
            Change photo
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
        <ChatitIdBadge id={me.chatit_id} />
      </div>
      <EditableField
        label="Your name"
        value={me.full_name ?? ""}
        maxLength={60}
        placeholder="Add your name"
        onSave={async (v) => void (await patchMe({ full_name: v }))}
      />
      <EditableField
        label="About"
        value={me.about ?? ""}
        maxLength={140}
        placeholder="Add a status"
        onSave={async (v) => void (await patchMe({ about: v }))}
      />
      <p className="px-7 text-sm text-muted-foreground">
        People find you by your ChatIT ID. Your email address is never shown to them.
      </p>
    </div>
  );
}

function SettingRow({
  icon,
  title,
  description,
  children,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-5 px-6 py-3.5">
      <span className="text-muted-foreground [&_svg]:size-5">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="text-[15px]">{title}</div>
        {description ? <div className="text-sm text-muted-foreground">{description}</div> : null}
      </div>
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-panel py-2">
      <h3 className="px-6 pt-2 pb-1 text-sm font-medium text-primary">{title}</h3>
      {children}
    </section>
  );
}

function SettingsPanel() {
  const me = useChat((s) => s.me);
  const gmail = useChat((s) => s.gmail);
  const setPanel = useChat((s) => s.setPanel);
  const { setTheme } = useTheme();
  const clerk = useClerk();
  const [syncing, setSyncing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!me) return null;
  const settings = { ...DEFAULT_SETTINGS, ...me.settings };

  const update = async (patch: UserSettings) => {
    useChat.getState().setMe({ ...me, settings: { ...settings, ...patch } });
    try {
      await patchMe({ settings: patch });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save setting");
    }
  };

  const toggleDesktop = async (on: boolean) => {
    if (on && "Notification" in window && Notification.permission !== "granted") {
      const result = await Notification.requestPermission();
      if (result !== "granted") {
        toast.error("Notifications are blocked in your browser settings");
        return;
      }
    }
    void update({ desktopNotifications: on });
  };

  return (
    <div className="space-y-3 bg-background pb-8">
      <button
        type="button"
        onClick={() => setPanel("profile")}
        className="flex w-full cursor-pointer items-center gap-4 bg-panel px-6 py-5 text-left hover:bg-hover"
      >
        <UserAvatar name={me.full_name || "You"} seed={me.chatit_id} src={me.avatar_url} className="size-16" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-lg font-medium">{me.full_name || "You"}</div>
          <div className="truncate text-sm text-muted-foreground">{me.about}</div>
        </div>
        <ChevronRight className="size-5 text-muted-foreground" />
      </button>

      <Section title="Your ChatIT ID">
        <div className="flex flex-col gap-3 px-6 pt-1 pb-3">
          <ChatitIdBadge id={me.chatit_id} className="self-start" />
          <p className="text-sm text-muted-foreground">
            Share your ID ({formatChatitId(me.chatit_id)}) so people can start a chat with you.
          </p>
        </div>
      </Section>

      <Section title="Account">
        <SettingRow
          icon={<RanEddieMark className="size-5 text-[8px]" />}
          title="RanEddie ID"
          description="Your sign-in for every RanEddie app"
        >
          <Button asChild variant="outline" size="sm">
            <a href={`${RANEDDIE_ID_URL}/account`} target="_blank" rel="noreferrer">
              Manage <ExternalLink />
            </a>
          </Button>
        </SettingRow>
      </Section>

      <Section title="Connected email">
        <div className="space-y-3 px-6 pt-1 pb-3">
          <MailProviders connected={Boolean(gmail?.connected)} connectedEmail={me.email} next="/chat" compact />
          {gmail?.connected ? (
            <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
              <span>{gmail.lastSyncedAt ? `Last synced ${chatListTime(gmail.lastSyncedAt)}` : "Not synced yet"}</span>
              <Button
                variant="ghost"
                size="sm"
                disabled={syncing}
                onClick={async () => {
                  setSyncing(true);
                  await runSync(true);
                  setSyncing(false);
                }}
              >
                <RefreshCw className={cn(syncing && "animate-spin")} /> Sync now
              </Button>
            </div>
          ) : null}
        </div>
        <SettingRow
          icon={<Mail />}
          title="Keep chat emails out of my inbox"
          description='Chat emails skip your Inbox and are filed under the "ChatIT" label'
        >
          <Switch checked={settings.archiveChatEmails} onCheckedChange={(v) => void update({ archiveChatEmails: v })} />
        </SettingRow>
      </Section>

      <Section title="Notifications">
        <SettingRow icon={<Bell />} title="Sounds" description="Play a sound for incoming messages">
          <Switch checked={settings.sounds} onCheckedChange={(v) => void update({ sounds: v })} />
        </SettingRow>
        <SettingRow icon={<Bell />} title="Desktop notifications" description="Show alerts when ChatIT is in the background">
          <Switch checked={settings.desktopNotifications} onCheckedChange={(v) => void toggleDesktop(v)} />
        </SettingRow>
      </Section>

      <Section title="Chats">
        <SettingRow icon={<MessageSquare />} title="Enter is send" description="Shift+Enter adds a new line">
          <Switch checked={settings.enterToSend} onCheckedChange={(v) => void update({ enterToSend: v })} />
        </SettingRow>
        <SettingRow icon={<Palette />} title="Theme">
          <div className="flex rounded-lg bg-secondary p-0.5 text-sm">
            {(["system", "light", "dark"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTheme(t);
                  void update({ theme: t });
                }}
                className={cn(
                  "cursor-pointer rounded-md px-2.5 py-1 capitalize",
                  settings.theme === t ? "bg-panel shadow-sm" : "text-muted-foreground",
                )}
              >
                {t === "dark" ? <Moon className="inline size-3.5" /> : null} {t}
              </button>
            ))}
          </div>
        </SettingRow>
      </Section>

      <Section title="Privacy">
        <SettingRow icon={<Shield />} title="Read receipts" description="If turned off, you won't send or receive read receipts">
          <Switch checked={settings.readReceipts} onCheckedChange={(v) => void update({ readReceipts: v })} />
        </SettingRow>
      </Section>

      <Section title="Danger zone">
        <button type="button" onClick={() => void signOut(clerk)} className="w-full cursor-pointer text-left hover:bg-hover">
          <SettingRow icon={<LogOut />} title="Log out" />
        </button>
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full cursor-pointer text-left text-destructive hover:bg-hover"
        >
          <SettingRow
            icon={<Trash2 className="text-destructive" />}
            title="Delete my ChatIT account"
            description="Disconnects your email and deletes your ChatIT profile"
          />
        </button>
        <div className="flex gap-4 px-6 pt-3 pb-2 text-sm text-muted-foreground">
          <a href="/privacy" target="_blank" className="inline-flex items-center gap-1 hover:underline">
            Privacy policy <ExternalLink className="size-3" />
          </a>
          <a href="/terms" target="_blank" className="inline-flex items-center gap-1 hover:underline">
            Terms <ExternalLink className="size-3" />
          </a>
        </div>
      </Section>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete your ChatIT account?"
        description="This disconnects your email, deletes your ChatIT profile and frees your ChatIT ID. Messages you already sent stay with the people you sent them to. Your RanEddie ID is not deleted. This cannot be undone."
        confirmLabel="Delete account"
        destructive
        onConfirm={async () => {
          try {
            await api("/api/me", { method: "DELETE" });
            await signOut(clerk);
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not delete account");
          }
        }}
      />
    </div>
  );
}

/* ----------------------------- People (by ChatIT ID) ----------------------------- */

const ID_RE = /^[A-Z0-9]{7}$/;
const cleanId = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

function useIdLookup(raw: string) {
  const id = cleanId(raw);
  const [result, setResult] = useState<{ id: string; user: UserSearchResult | null } | null>(null);
  useEffect(() => {
    if (!ID_RE.test(id)) return;
    let alive = true;
    const t = setTimeout(async () => {
      try {
        const res = await api<{ users: UserSearchResult[] }>(`/api/users/search?q=${id}`);
        if (alive) setResult({ id, user: res.users[0] ?? null });
      } catch {
        if (alive) setResult({ id, user: null });
      }
    }, 200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [id]);
  const current = result && result.id === id ? result : null;
  return { id, valid: ID_RE.test(id), loading: ID_RE.test(id) && !current, user: current?.user ?? null, notFound: Boolean(current && !current.user) };
}

function IdInput({ value, onChange, onEnter }: { value: string; onChange: (v: string) => void; onEnter?: () => void }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">ID</span>
      <Input
        autoFocus
        value={formatChatitId(cleanId(value))}
        onChange={(e) => onChange(cleanId(e.target.value))}
        onKeyDown={(e) => e.key === "Enter" && onEnter?.()}
        placeholder="ABC-DEFG"
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        className="h-11 bg-secondary pl-10 font-mono text-base tracking-[0.2em] uppercase"
      />
    </div>
  );
}

function PersonRow({
  name,
  seed,
  avatar,
  subtitle,
  onClick,
  right,
}: {
  name: string;
  seed: string;
  avatar?: string | null;
  subtitle?: ReactNode;
  onClick: () => void;
  right?: ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-4 px-5 py-2.5 text-left hover:bg-hover">
      <UserAvatar name={name} seed={seed} src={avatar} className="size-11" />
      <div className="min-w-0 flex-1 border-b border-border/60 pb-2.5">
        <div className="truncate text-[15px]">{name}</div>
        <div className="truncate text-sm text-muted-foreground">{subtitle}</div>
      </div>
      {right}
    </button>
  );
}

function useRecentContacts() {
  const conversations = useChat((s) => s.conversations);
  const me = useChat((s) => s.me);
  const seen = new Map<string, { chatit_id: string; full_name: string | null; avatar_url: string | null; about: string | null }>();
  for (const c of conversations) {
    for (const p of c.participants) {
      if (!p.chatit_id || p.user_id === me?.id || seen.has(p.chatit_id)) continue;
      seen.set(p.chatit_id, { chatit_id: p.chatit_id, full_name: p.full_name, avatar_url: p.avatar_url, about: p.about });
    }
  }
  return [...seen.values()].slice(0, 40);
}

function NewChatPanel() {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const lookup = useIdLookup(query);
  const contacts = useRecentContacts();
  const setPanel = useChat((s) => s.setPanel);
  const me = useChat((s) => s.me);
  const router = useRouter();

  const open = async (chatitId: string) => {
    if (chatitId === me?.chatit_id) return toast.error("That's your own ChatIT ID");
    setBusy(true);
    try {
      const id = await startConversation([chatitId]);
      setPanel(null);
      router.push(`/chat/${id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start chat");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pb-6">
      <div className="sticky top-0 z-10 space-y-2 bg-panel px-4 pt-4 pb-3">
        <IdInput value={query} onChange={setQuery} onEnter={() => lookup.user && void open(lookup.user.chatit_id)} />
        <p className="px-1 text-xs text-muted-foreground">Enter the 7-character ChatIT ID of the person you want to message.</p>
      </div>

      {busy ? (
        <div className="flex justify-center py-6">
          <Loader2 className="size-6 animate-spin text-primary" />
        </div>
      ) : null}

      {lookup.valid ? (
        lookup.loading ? (
          <p className="px-6 py-4 text-sm text-muted-foreground">Looking up {formatChatitId(lookup.id)}…</p>
        ) : lookup.user ? (
          <PersonRow
            name={lookup.user.full_name || "ChatIT user"}
            seed={lookup.user.chatit_id}
            avatar={lookup.user.avatar_url}
            subtitle={lookup.user.about || formatChatitId(lookup.user.chatit_id)}
            onClick={() => void open(lookup.user!.chatit_id)}
            right={<span className="text-sm font-medium text-primary">Message</span>}
          />
        ) : (
          <div className="mx-4 rounded-xl bg-secondary/70 p-4 text-sm text-muted-foreground">
            No one on ChatIT has the ID <span className="font-mono font-semibold">{formatChatitId(lookup.id)}</span>. Check the ID and try again.
          </div>
        )
      ) : null}

      <button
        type="button"
        onClick={() => useChat.getState().setPanel("new-group")}
        className="mt-2 flex w-full cursor-pointer items-center gap-4 px-5 py-3 text-left hover:bg-hover"
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Users className="size-5" />
        </span>
        <span className="text-[15px]">New group</span>
      </button>

      {contacts.length ? <div className="px-6 pt-4 pb-1 text-sm font-medium text-primary">Your contacts</div> : null}
      {contacts.map((c) => (
        <PersonRow
          key={c.chatit_id}
          name={c.full_name || "ChatIT user"}
          seed={c.chatit_id}
          avatar={c.avatar_url}
          subtitle={c.about || formatChatitId(c.chatit_id)}
          onClick={() => void open(c.chatit_id)}
        />
      ))}

      {me ? (
        <div className="mx-4 mt-6 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          <p className="mb-2">Want someone to message you? Share your ID:</p>
          <ChatitIdBadge id={me.chatit_id} />
        </div>
      ) : null}
    </div>
  );
}

function NewGroupPanel() {
  const [step, setStep] = useState<1 | 2>(1);
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<{ chatit_id: string; name: string; avatar?: string | null }[]>([]);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const lookup = useIdLookup(query);
  const contacts = useRecentContacts();
  const setPanel = useChat((s) => s.setPanel);
  const router = useRouter();

  const add = (chatit_id: string, name: string, avatar?: string | null) => {
    if (members.some((m) => m.chatit_id === chatit_id)) return;
    setMembers((m) => [...m, { chatit_id, name, avatar }]);
    setQuery("");
  };

  const create = async () => {
    setBusy(true);
    try {
      const id = await startConversation(
        members.map((m) => m.chatit_id),
        { title: title.trim(), group: true },
      );
      setPanel(null);
      router.push(`/chat/${id}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create group");
    } finally {
      setBusy(false);
    }
  };

  if (step === 2) {
    return (
      <div className="space-y-6 px-6 py-8">
        <div className="flex justify-center">
          <span className="flex size-32 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Users className="size-12" />
          </span>
        </div>
        <div>
          <label className="text-sm text-primary" htmlFor="group-name">
            Group name
          </label>
          <input
            id="group-name"
            autoFocus
            value={title}
            maxLength={60}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && title.trim() && void create()}
            placeholder="e.g. Weekend plans"
            className="mt-2 w-full border-b-2 border-primary bg-transparent pb-1 text-[15px] outline-none"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {members.length} member{members.length === 1 ? "" : "s"}: {members.map((m) => m.name).join(", ")}
        </p>
        <div className="flex justify-between">
          <Button variant="ghost" onClick={() => setStep(1)}>
            Back
          </Button>
          <Button disabled={!title.trim() || busy} onClick={() => void create()}>
            {busy ? <Loader2 className="animate-spin" /> : <Check />} Create group
          </Button>
        </div>
      </div>
    );
  }

  const suggestions = contacts.filter((c) => !members.some((m) => m.chatit_id === c.chatit_id));

  return (
    <div className="pb-24">
      <div className="sticky top-0 z-10 space-y-2 bg-panel px-4 py-3">
        {members.length ? (
          <div className="flex flex-wrap gap-1.5">
            {members.map((m) => (
              <span key={m.chatit_id} className="flex items-center gap-1.5 rounded-full bg-secondary py-0.5 pr-1 pl-0.5 text-sm">
                <UserAvatar name={m.name} seed={m.chatit_id} src={m.avatar} className="size-6" />
                <span className="max-w-32 truncate">{m.name}</span>
                <button
                  type="button"
                  className="cursor-pointer rounded-full p-0.5 hover:bg-accent"
                  onClick={() => setMembers((all) => all.filter((x) => x.chatit_id !== m.chatit_id))}
                  aria-label={`Remove ${m.name}`}
                >
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
        ) : null}
        <IdInput
          value={query}
          onChange={setQuery}
          onEnter={() => lookup.user && add(lookup.user.chatit_id, lookup.user.full_name || "ChatIT user", lookup.user.avatar_url)}
        />
      </div>
      {lookup.valid && lookup.user ? (
        <PersonRow
          name={lookup.user.full_name || "ChatIT user"}
          seed={lookup.user.chatit_id}
          avatar={lookup.user.avatar_url}
          subtitle={formatChatitId(lookup.user.chatit_id)}
          onClick={() => add(lookup.user!.chatit_id, lookup.user!.full_name || "ChatIT user", lookup.user!.avatar_url)}
          right={<UserPlus className="size-5 text-primary" />}
        />
      ) : lookup.notFound ? (
        <p className="px-6 py-3 text-sm text-muted-foreground">No ChatIT user with ID {formatChatitId(lookup.id)}.</p>
      ) : null}
      {suggestions.length ? <div className="px-6 pt-4 pb-1 text-sm font-medium text-primary">Your contacts</div> : null}
      {suggestions.map((c) => (
        <PersonRow
          key={c.chatit_id}
          name={c.full_name || "ChatIT user"}
          seed={c.chatit_id}
          avatar={c.avatar_url}
          subtitle={formatChatitId(c.chatit_id)}
          onClick={() => add(c.chatit_id, c.full_name || "ChatIT user", c.avatar_url)}
        />
      ))}
      {members.length ? (
        <div className="absolute right-0 bottom-0 left-0 flex justify-center bg-gradient-to-t from-panel via-panel to-transparent py-5">
          <Button size="icon-lg" className="size-14 rounded-full shadow-lg" onClick={() => setStep(2)} aria-label="Next">
            <ArrowLeft className="size-6 rotate-180" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ArchivedPanel({ activeId }: { activeId: string | null }) {
  const conversations = useChat((s) => s.conversations);
  const me = useChat((s) => s.me);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const archived = conversations.filter((c) => c.archived);
  return (
    <div>
      <p className="px-6 py-4 text-sm text-muted-foreground">
        Archived chats stay archived when new messages arrive. Use the chat menu to unarchive.
      </p>
      {archived.length === 0 ? <p className="px-6 py-10 text-center text-sm text-muted-foreground">No archived chats</p> : null}
      {archived.map((c) => (
        <ConversationItem key={c.id} c={c} me={me} active={c.id === activeId} onDelete={(x) => setToDelete(x.id)} />
      ))}
      <ConfirmDialog
        open={Boolean(toDelete)}
        onOpenChange={(o) => !o && setToDelete(null)}
        title="Delete this chat?"
        description="The chat is removed from your list. Emails already in Gmail are not affected."
        confirmLabel="Delete chat"
        destructive
        onConfirm={() => {
          if (toDelete) void import("./actions").then((a) => a.updateConversation(toDelete, { delete: true }));
          setToDelete(null);
        }}
      />
    </div>
  );
}
