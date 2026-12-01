/** Gmail scope ChatIT requests: send mail only (Google "sensitive" scope, no mailbox access). */
export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";
/** Older connections granted gmail.modify, which also allows sending. */
export const GMAIL_SEND_CAPABLE_SCOPES = [GMAIL_SCOPE, "https://www.googleapis.com/auth/gmail.modify"];
export const GOOGLE_SCOPES = ["openid", "email", "profile", GMAIL_SCOPE].join(" ");

export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024; // per message (Gmail limit is 25 MB incl. encoding)
export const MAX_FILES_PER_MESSAGE = 10;
export const MAX_MESSAGE_LENGTH = 10000;
export const GMAIL_LABEL_NAME = "ChatIT";

export const HEADER_APP = "X-ChatIT-App";
export const HEADER_CONVERSATION = "X-ChatIT-Conversation";
export const HEADER_MESSAGE = "X-ChatIT-Message-Id";
