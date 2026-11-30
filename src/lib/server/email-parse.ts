import "server-only";

import { headerValue, type GmailMessage, type GmailPart } from "@/lib/server/gmail";

export type ParsedAttachment = {
  filename: string;
  mimeType: string;
  size: number;
  attachmentId?: string;
  data?: string;
};

export type ParsedEmail = {
  id: string;
  threadId: string;
  labelIds: string[];
  from: { name: string | null; email: string } | null;
  to: string[];
  cc: string[];
  subject: string;
  messageIdHeader: string | null;
  inReplyTo: string | null;
  references: string[];
  date: Date;
  text: string;
  attachments: ParsedAttachment[];
  appConversationId: string | null;
  appMessageId: string | null;
};

export function parseAddress(value: string | null): { name: string | null; email: string } | null {
  if (!value) return null;
  const angle = value.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  if (angle) return { name: angle[1].trim() || null, email: angle[2].trim().toLowerCase() };
  const bare = value.match(/[^\s<>,;"]+@[^\s<>,;"]+/);
  return bare ? { name: null, email: bare[0].toLowerCase() } : null;
}

export function parseAddressList(value: string | null): string[] {
  if (!value) return [];
  // Split on commas that are not inside quotes
  const parts = value.match(/(?:"[^"]*"|[^,])+/g) ?? [];
  return parts.map((p) => parseAddress(p)?.email).filter((e): e is string => Boolean(e));
}

function decodeData(data?: string) {
  return data ? Buffer.from(data, "base64url").toString("utf8") : "";
}

function walk(part: GmailPart | undefined, acc: { text: string[]; html: string[]; attachments: ParsedAttachment[] }) {
  if (!part) return;
  const mime = (part.mimeType ?? "").toLowerCase();
  const disposition = headerValue(part.headers, "Content-Disposition") ?? "";
  const isAttachment = Boolean(part.filename) && (part.body?.attachmentId || /attachment|inline/i.test(disposition));

  if (isAttachment && !mime.startsWith("multipart/")) {
    acc.attachments.push({
      filename: part.filename || "attachment",
      mimeType: mime || "application/octet-stream",
      size: part.body?.size ?? 0,
      attachmentId: part.body?.attachmentId,
      data: part.body?.data,
    });
    return;
  }
  if (mime === "text/plain" && part.body?.data) acc.text.push(decodeData(part.body.data));
  else if (mime === "text/html" && part.body?.data) acc.html.push(decodeData(part.body.data));
  part.parts?.forEach((p) => walk(p, acc));
}

export function htmlToText(html: string) {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "")
    .replace(/<div[^>]*class="?gmail_quote[\s\S]*$/i, "")
    .replace(/<blockquote[\s\S]*?<\/blockquote>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Removes quoted history, signatures and our own footer from a reply. */
export function stripReply(text: string) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1] ?? "";
    if (line === "-- " || line === "--") break; // signature delimiter (also our footer)
    if (/^On .+wrote:\s*$/i.test(line)) break;
    if (/^On .+/i.test(line) && /wrote:\s*$/i.test(next)) break;
    if (/^Le .+a écrit\s*:\s*$/i.test(line) || /^Am .+schrieb.*:\s*$/i.test(line)) break;
    if (/^-{2,}\s*(Original|Forwarded) Message\s*-{2,}/i.test(line)) break;
    if (/^_{5,}$/.test(line)) break;
    if (/^From: .+/.test(line) && /^(Sent|Date): /.test(next)) break;
    if (/^Sent from my (iPhone|iPad|Android|mobile)/i.test(line)) break;
    if (line.startsWith(">")) continue;
    out.push(line);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function parseGmailMessage(msg: GmailMessage): ParsedEmail {
  const headers = msg.payload?.headers;
  const acc = { text: [] as string[], html: [] as string[], attachments: [] as ParsedAttachment[] };
  walk(msg.payload, acc);
  const raw = acc.text.length ? acc.text.join("\n") : htmlToText(acc.html.join("\n"));
  const refs = (headerValue(headers, "References") ?? "").match(/<[^>]+>/g) ?? [];
  const dateHeader = headerValue(headers, "Date");
  const date = msg.internalDate ? new Date(Number(msg.internalDate)) : dateHeader ? new Date(dateHeader) : new Date();

  return {
    id: msg.id,
    threadId: msg.threadId,
    labelIds: msg.labelIds ?? [],
    from: parseAddress(headerValue(headers, "From")),
    to: parseAddressList(headerValue(headers, "To")),
    cc: parseAddressList(headerValue(headers, "Cc")),
    subject: headerValue(headers, "Subject") ?? "",
    messageIdHeader: headerValue(headers, "Message-ID") ?? headerValue(headers, "Message-Id"),
    inReplyTo: headerValue(headers, "In-Reply-To"),
    references: refs,
    date: isNaN(date.getTime()) ? new Date() : date,
    text: stripReply(raw),
    attachments: acc.attachments,
    appConversationId: headerValue(headers, "X-GoDraw-Conversation"),
    appMessageId: headerValue(headers, "X-GoDraw-Message-Id"),
  };
}
