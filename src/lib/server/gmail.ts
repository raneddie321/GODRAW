import "server-only";

import { HttpError } from "@/lib/server/http";

const API = "https://gmail.googleapis.com/gmail/v1/users/me";
const UPLOAD = "https://gmail.googleapis.com/upload/gmail/v1/users/me";

export type GmailHeader = { name: string; value: string };
export type GmailPart = {
  partId?: string;
  mimeType?: string;
  filename?: string;
  headers?: GmailHeader[];
  body?: { size?: number; data?: string; attachmentId?: string };
  parts?: GmailPart[];
};
export type GmailMessage = {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet?: string;
  internalDate?: string;
  historyId?: string;
  payload?: GmailPart;
};

export class GmailApiError extends HttpError {}

async function gmail<T>(token: string, url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...(init.headers ?? {}) },
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let message = `Gmail API error ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      if (parsed.error?.message) message = `Gmail: ${parsed.error.message}`;
    } catch {
      /* ignore */
    }
    const code = res.status === 401 ? "gmail_not_connected" : res.status === 404 ? "not_found" : "gmail_api_error";
    console.error(`[gmail] ${res.status} ${url.split("?")[0]}: ${message}`);
    throw new GmailApiError(res.status === 401 ? 409 : res.status, message, code);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export function getProfile(token: string) {
  return gmail<{ emailAddress: string; historyId: string; messagesTotal: number }>(token, `${API}/profile`);
}

export function getMessage(token: string, id: string, format: "full" | "metadata" | "minimal" = "full", headers?: string[]) {
  const params = new URLSearchParams({ format });
  headers?.forEach((h) => params.append("metadataHeaders", h));
  return gmail<GmailMessage>(token, `${API}/messages/${id}?${params}`);
}

export function listMessages(token: string, q: string, maxResults = 25) {
  const params = new URLSearchParams({ q, maxResults: String(maxResults) });
  return gmail<{ messages?: { id: string; threadId: string }[] }>(token, `${API}/messages?${params}`);
}

export type HistoryResponse = {
  history?: { id: string; messagesAdded?: { message: { id: string; threadId: string; labelIds?: string[] } }[] }[];
  historyId: string;
  nextPageToken?: string;
};

export function listHistory(token: string, startHistoryId: string, pageToken?: string) {
  const params = new URLSearchParams({ startHistoryId, historyTypes: "messageAdded", maxResults: "100" });
  if (pageToken) params.set("pageToken", pageToken);
  return gmail<HistoryResponse>(token, `${API}/history?${params}`);
}

export async function getAttachment(token: string, messageId: string, attachmentId: string) {
  const res = await gmail<{ data: string; size: number }>(token, `${API}/messages/${messageId}/attachments/${attachmentId}`);
  return Buffer.from(res.data, "base64url");
}

export function modifyMessage(token: string, id: string, addLabelIds: string[], removeLabelIds: string[]) {
  return gmail<GmailMessage>(token, `${API}/messages/${id}/modify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ addLabelIds, removeLabelIds }),
  });
}

export async function ensureLabel(token: string, name: string): Promise<string> {
  const { labels } = await gmail<{ labels?: { id: string; name: string }[] }>(token, `${API}/labels`);
  const existing = labels?.find((l) => l.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing.id;
  const created = await gmail<{ id: string }>(token, `${API}/labels`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      labelListVisibility: "labelShow",
      messageListVisibility: "show",
      color: { backgroundColor: "#16a766", textColor: "#ffffff" },
    }),
  });
  return created.id;
}

/**
 * Sends a raw RFC 822 message through the media-upload endpoint, which accepts
 * messages up to 35 MB (the JSON endpoint is limited to ~5 MB).
 */
export async function sendRawMessage(token: string, raw: Buffer, threadId?: string | null) {
  const boundary = `godraw_${crypto.randomUUID().replace(/-/g, "")}`;
  const metadata = JSON.stringify(threadId ? { threadId } : {});
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n` +
        `--${boundary}\r\nContent-Type: message/rfc822\r\n\r\n`,
    ),
    raw,
    Buffer.from(`\r\n--${boundary}--`),
  ]);
  try {
    return await gmail<GmailMessage>(token, `${UPLOAD}/messages/send?uploadType=multipart`, {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: new Uint8Array(body),
    });
  } catch (e) {
    // A stale thread id (e.g. thread deleted in Gmail) makes Gmail reject the send; retry without it.
    if (threadId && e instanceof GmailApiError && (e.status === 404 || e.status === 400)) {
      return sendRawMessage(token, raw, null);
    }
    throw e;
  }
}

export function headerValue(headers: GmailHeader[] | undefined, name: string) {
  const lower = name.toLowerCase();
  return headers?.find((h) => h.name.toLowerCase() === lower)?.value ?? null;
}
