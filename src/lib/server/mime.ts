import "server-only";

import MailComposer from "nodemailer/lib/mail-composer";

import { HEADER_APP, HEADER_CONVERSATION, HEADER_MESSAGE } from "@/lib/constants";

export type OutgoingAttachment = { filename: string; contentType: string; content: Buffer };

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function linkify(html: string) {
  return html.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" style="color:#0f8a6a">$1</a>');
}

export async function buildMime(opts: {
  from: { name: string; address: string };
  to: string[];
  subject: string;
  body: string;
  conversationId: string;
  messageId: string;
  messageIdHeader: string;
  inReplyTo?: string | null;
  references?: string[];
  attachments: OutgoingAttachment[];
  chatUrl: string;
}): Promise<Buffer> {
  const textFooter = `\n\n-- \nSent with GoDraw — reply to this email to answer, or continue the chat at ${opts.chatUrl}`;
  const text = (opts.body || (opts.attachments.length ? `Sent ${opts.attachments.length} attachment(s)` : "")) + textFooter;

  const bodyHtml = opts.body
    ? linkify(escapeHtml(opts.body)).replace(/\n/g, "<br>")
    : `<i>Sent ${opts.attachments.length} attachment(s)</i>`;

  const html = `<!doctype html><html><body style="margin:0;padding:16px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.45;color:#1f2933">
<div style="max-width:560px">
<div style="display:inline-block;background:#dcf8e6;border-radius:12px;padding:10px 14px;white-space:normal;word-wrap:break-word">${bodyHtml}</div>
<div class="gmail_quote_marker" style="margin-top:18px;font-size:12px;color:#8a94a0">-- <br>Sent with <b>GoDraw</b> · reply to this email to answer, or <a href="${escapeHtml(
    opts.chatUrl,
  )}" style="color:#0f8a6a">open the chat</a>.</div>
</div></body></html>`;

  const composer = new MailComposer({
    from: opts.from,
    to: opts.to,
    subject: opts.subject,
    text,
    html,
    messageId: opts.messageIdHeader,
    inReplyTo: opts.inReplyTo ?? undefined,
    references: opts.references?.length ? opts.references : undefined,
    headers: {
      [HEADER_APP]: "1",
      [HEADER_CONVERSATION]: opts.conversationId,
      [HEADER_MESSAGE]: opts.messageId,
    },
    attachments: opts.attachments.map((a) => ({ filename: a.filename, contentType: a.contentType, content: a.content })),
  });

  return new Promise<Buffer>((resolve, reject) => {
    composer.compile().build((err, message) => (err ? reject(err) : resolve(message)));
  });
}
