export type UserSettings = {
  theme?: "system" | "light" | "dark";
  enterToSend?: boolean;
  sounds?: boolean;
  desktopNotifications?: boolean;
  readReceipts?: boolean;
  /** Remove ChatIT chat emails from the Gmail inbox (they stay under the "ChatIT" label). */
  archiveChatEmails?: boolean;
};

export const DEFAULT_SETTINGS: Required<UserSettings> = {
  theme: "system",
  enterToSend: true,
  sounds: true,
  desktopNotifications: false,
  readReceipts: true,
  archiveChatEmails: true,
};

export type Profile = {
  id: string;
  email: string;
  chatit_id: string;
  clerk_user_id: string | null;
  onboarded_at: string | null;
  mail_provider: "gmail" | "outlook" | "yahoo" | null;
  full_name: string | null;
  avatar_url: string | null;
  about: string;
  settings: UserSettings;
  gmail_connected: boolean;
  last_seen_at: string | null;
  created_at: string;
};

export type Participant = {
  email: string;
  user_id: string | null;
  chatit_id: string | null;
  role: "admin" | "member";
  last_read_at: string | null;
  full_name: string | null;
  avatar_url: string | null;
  about: string | null;
  last_seen_at: string | null;
  read_receipts: boolean;
};

export type ConversationSummary = {
  id: string;
  is_group: boolean;
  title: string | null;
  avatar_url: string | null;
  created_at: string;
  last_message_at: string | null;
  last_message_preview: string | null;
  last_message_sender_email: string | null;
  pinned: boolean;
  muted: boolean;
  archived: boolean;
  last_read_at: string | null;
  cleared_at: string | null;
  unread_count: number;
  participants: Participant[];
};

export type Attachment = {
  id: string;
  message_id: string;
  conversation_id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
};

export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  sender_email: string;
  sender_name: string | null;
  body: string;
  kind: "text" | "image" | "file" | "audio" | "system";
  source: "app" | "email";
  status: "sending" | "sent" | "failed";
  error: string | null;
  reply_to_id: string | null;
  deleted_at: string | null;
  created_at: string;
  attachments?: Attachment[];
  /** client-only: local object URLs for optimistic previews */
  localFiles?: { name: string; type: string; size: number; url: string }[];
};

export type UserSearchResult = {
  id: string;
  chatit_id: string;
  full_name: string | null;
  avatar_url: string | null;
  about: string | null;
};
