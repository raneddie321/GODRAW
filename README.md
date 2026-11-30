# GoDraw — a Gmail-powered messenger

GoDraw looks and feels like a modern chat app, but every message is delivered through the sender's own Gmail account.

- **Real-time between GoDraw users** (Supabase Realtime: messages, typing indicators, online presence, read receipts)
- **Works with any email address** — non-users receive a normal email and their Gmail replies appear in the chat
- 1:1 and group chats, replies/quotes, photos & files (up to 20 MB, sent as real Gmail attachments)
- Chat list with search (chats, contacts and full message text), unread counts, pin, mute, archive, clear, delete
- Profile (name, photo, about) and settings (theme, sounds, desktop notifications, Enter-to-send, read receipts,
  keep chat emails out of the Gmail inbox)

**Setup / deployment guide: see [SETUP.md](./SETUP.md).**

## Stack

Next.js 16 (App Router, TypeScript) · Tailwind CSS v4 · shadcn/ui (Radix) · Supabase (Postgres, Auth with Google,
Storage, Realtime) · Gmail API · Vercel

## How it works

1. Users sign in with Google through Supabase Auth. The app requests the `gmail.modify` scope with offline access;
   `/auth/callback` stores the Google access + refresh tokens **encrypted (AES-256-GCM)** in `google_tokens`
   (no RLS policies → only the server can read them).
2. Sending (`POST /api/messages`): the message row is written to Postgres (so other GoDraw users see it instantly via
   Realtime), then a MIME email is built and sent through the sender's Gmail (`users.messages.send`, media upload
   endpoint, up to 35 MB). Emails carry `X-GoDraw-Conversation` / `X-GoDraw-Message-Id` headers and proper
   `Message-ID`/`In-Reply-To`/`References` so they thread in Gmail.
3. Receiving (`POST /api/sync`, called by the app every 20 s while open): reads new Gmail history and imports
   messages that belong to a chat (GoDraw emails, replies to them, mail exchanged with a 1:1 contact). Everything else
   in the mailbox is ignored. Imported chat emails are labelled `GoDraw` (and optionally archived out of the inbox).
4. Files are uploaded by the browser straight to a private Supabase Storage bucket through one-time signed upload URLs,
   then attached to the Gmail message by the server.

## Project layout

```
supabase/migrations/       database schema, RLS, storage buckets, realtime (already applied)
src/proxy.ts               session refresh + route protection (Next 16 "proxy", formerly middleware)
src/app/auth/callback      OAuth callback → stores Gmail tokens
src/app/api/*              server API (messages, uploads, sync, conversations, profile, health)
src/lib/server/*           Gmail client, MIME builder, email parser, sync engine, token crypto
src/components/chat/*      the messaging UI
src/components/ui/*        shadcn/ui components
```

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the values (see SETUP.md)
npm run dev
```

Add `http://localhost:3000/auth/callback` to Supabase → Authentication → URL Configuration → Redirect URLs.

`GET /api/health` reports which environment variables are present (never their values) and whether the database is
reachable.
