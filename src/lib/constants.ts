/** Gmail scope that allows reading, labelling and sending mail (no permanent deletion). */
export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.modify";
export const GOOGLE_SCOPES = ["openid", "email", "profile", GMAIL_SCOPE].join(" ");

export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024; // per message (Gmail limit is 25 MB incl. encoding)
export const MAX_FILES_PER_MESSAGE = 10;
export const MAX_MESSAGE_LENGTH = 10000;
export const GMAIL_LABEL_NAME = "GoDraw";

export const HEADER_APP = "X-GoDraw-App";
export const HEADER_CONVERSATION = "X-GoDraw-Conversation";
export const HEADER_MESSAGE = "X-GoDraw-Message-Id";
