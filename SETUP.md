# ChatIT — Setup Guide

**Live app:** https://chatit.raneddie.com

## How sign-in works now

1. **RanEddie ID** (Clerk app "RanEddie ID", production instance on `clerk.raneddie.com`). ChatIT only uses the
   public publishable key and verifies sessions with Clerk's public keys, so **no Clerk secret is stored in ChatIT**.
   This works because ChatIT runs on a `raneddie.com` subdomain.
2. The first sign-in creates a ChatIT account with a unique **7-character ChatIT ID** (shown in Setup and Settings).
3. **Setup:** display name, profile photo, about.
4. **Connect email:** Google (Gmail) works today; Outlook and Yahoo are shown as "Coming soon".
5. People find each other **only by ChatIT ID**. Email addresses are never shown to other users.

Google OAuth client settings needed (already done):
- Authorized JavaScript origin: `https://chatit.raneddie.com`
- Authorized redirect URI: `https://chatit.raneddie.com/auth/google/callback`

Production deploys from the `main` branch automatically.

---

## What is already done (you don't need to touch these)

| Item | Status |
|---|---|
| Supabase project **"ChatIT Messenger"** (ref `nxyqyyakqiwuspqgmnlj`, region Singapore) | ✅ Created |
| All database tables, indexes, triggers, RLS policies, storage buckets, realtime | ✅ Applied (no SQL needed from you) |
| Vercel project **godraw-messenger** linked to GitHub `raneddie321/GODRAW` | ✅ Created and deployed |
| Vercel env vars `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `TOKEN_ENCRYPTION_KEY` | ✅ Added |

**Database tables I created:** `profiles`, `google_tokens` (encrypted Google tokens, server-only), `conversations`,
`conversation_participants`, `messages`, `attachments`. Storage buckets: `attachments` (private) and `avatars`
(public). The SQL is in `supabase/migrations/` for reference. **You do not need to run any SQL.**

## What you need to do (about 20 minutes)

Do the parts **in this order**: Google Cloud first (it gives you the keys), then Supabase, then Vercel.

---

## Part 1: Google Cloud (create the Google login and enable Gmail)

1. Open https://console.cloud.google.com and sign in with your Google account.
2. **Create a project:** click the project picker at the top-left (next to "Google Cloud"). Click **New Project**,
   name it `ChatIT`, then click **Create**. Make sure the new project is selected in the picker.
3. **Enable the Gmail API:** in the search bar at the top, type `Gmail API`, open it and click **Enable**.
4. **Set up the consent screen:** in the left menu, open **APIs & Services → OAuth consent screen** (it may be
   called **Google Auth Platform**). Click **Get started**.
   - App name: `ChatIT`
   - User support email: pick your email
   - Audience: **External**
   - Contact information: your email
   - Tick the agreement and click **Create**.
5. **Branding** (left menu → *Branding*):
   - Application home page: `https://godraw-messenger.vercel.app`
   - Application privacy policy link: `https://godraw-messenger.vercel.app/privacy`
   - Application terms of service link: `https://godraw-messenger.vercel.app/terms`
   - Click **Save**.
6. **Scopes** (left menu → *Data Access* → **Add or remove scopes**): tick these, or paste them into "Manually add
   scopes", then click **Update** and **Save**:
   - `openid`
   - `https://www.googleapis.com/auth/userinfo.email`
   - `https://www.googleapis.com/auth/userinfo.profile`
   - `https://www.googleapis.com/auth/gmail.modify`
7. **Test users** (left menu → *Audience* → **Test users → Add users**): add the Gmail address of **every person
   who will use the app** (you can add up to 100), then click **Save**. While the app is in "Testing", only these
   people can sign in.
8. **Create the OAuth client** (left menu → *Clients* → **Create client**):
   - Application type: **Web application**
   - Name: `ChatIT web`
   - **Authorized JavaScript origins** → Add URI: `https://godraw-messenger.vercel.app`
   - **Authorized redirect URIs** → Add URI: `https://nxyqyyakqiwuspqgmnlj.supabase.co/auth/v1/callback`
   - Click **Create**.
9. A dialog shows your **Client ID** (ends in `.apps.googleusercontent.com`) and **Client secret** (starts with
   `GOCSPX-`). **Copy both into a safe note.** You need them in Part 2 and Part 3.

> The redirect URI points at **Supabase**, not at Vercel. Supabase handles the Google login and then sends the user
> to `https://godraw-messenger.vercel.app/auth/callback`.

---

## Part 2: Supabase (turn on Google login)

Open https://supabase.com/dashboard/project/nxyqyyakqiwuspqgmnlj

1. **Enable Google sign-in:** left menu → **Authentication** → **Sign In / Providers** (may be called
   *Providers*). Click **Google**:
   - Turn on **Enable Sign in with Google**.
   - **Client IDs:** paste your Google **Client ID**.
   - **Client Secret (for OAuth):** paste your Google **Client secret**.
   - Click **Save**.
2. **Set the allowed URLs:** left menu → **Authentication** → **URL Configuration**:
   - **Site URL:** `https://godraw-messenger.vercel.app` → **Save**
   - **Redirect URLs** → **Add URL** → `https://godraw-messenger.vercel.app/auth/callback` → **Save URLs**
   - (Optional, only if you run the app on your own computer) also add `http://localhost:3000/auth/callback`
3. **Copy your service role key** (you need it in Part 3): left menu → ⚙️ **Project Settings** → **API Keys**.
   - Open the **Legacy API Keys** tab. Find **service_role**, click **Reveal** and copy it (a long string starting
     with `eyJ`).
   - *Alternatively*, on the main tab under **Secret keys**, copy the key starting with `sb_secret_`. Either one works.
   - ⚠️ This key bypasses all security rules. Never share it or put it in client-side code.

There are no other Supabase settings to change. Email confirmation, phone login and similar settings don't matter
because users sign in only with Google.

---

## Part 3: Vercel (add the remaining environment variables)

### Environment variables: complete list

| Variable Name | Value / where to get it | Provider | Secret? | Status |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://nxyqyyakqiwuspqgmnlj.supabase.co` | Supabase | No | ✅ Already added |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable key (`sb_publishable_…`) | Supabase | No (safe for browsers) | ✅ Already added |
| `TOKEN_ENCRYPTION_KEY` | Random 32-byte key I generated | Generated | **Yes** | ✅ Already added. **Never change it** or saved Gmail connections stop working |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API Keys → Legacy → `service_role` (Part 2, step 3) | Supabase | **Yes** | ❗ **You add** |
| `GOOGLE_CLIENT_ID` | Google Cloud → Clients → your "ChatIT web" client → Client ID (Part 1, step 9) | Google Cloud | No (but keep it private) | ❗ **You add** |
| `GOOGLE_CLIENT_SECRET` | Google Cloud → Clients → "ChatIT web" → Client secret (Part 1, step 9) | Google Cloud | **Yes** | ❗ **You add** |
| `NEXT_PUBLIC_SITE_URL` | `https://godraw-messenger.vercel.app` | You | No | Optional. The app already falls back to the Vercel production URL |

### How to add each variable

1. Open https://vercel.com, choose the team **raneddie321's projects**, then click the project **godraw-messenger**.
2. Click **Settings** (top tabs) → **Environment Variables** (left menu).
3. For **each** of `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`:
   - **Key:** the exact variable name from the table
   - **Value:** paste the value
   - **Environments:** tick **Production** and **Preview**. Development is only needed if you run `vercel dev`.
   - For the two secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_CLIENT_SECRET`), turn on **Sensitive**.
   - Click **Save**.

### Redeploy (required!)

Environment variables only apply to **new** deployments:

1. Click the **Deployments** tab.
2. On the top deployment (labelled **Production**), click **⋯** (three dots) → **Redeploy** → **Redeploy**.
3. Wait until it shows **Ready** (about 1 minute).
4. Open https://godraw-messenger.vercel.app/api/health and check for `"ready": true` and `"database": "ok"`. If a
   variable shows `false`, it is missing or misspelled.

> If visitors see a **Vercel login page** instead of the app, go to **Settings → Deployment Protection** and set
> **Vercel Authentication** to *Standard Protection* (which leaves the production URL public) or turn it off.

---

## Part 4: Try it

1. Open https://godraw-messenger.vercel.app and click **Continue with Google**.
2. On Google's screen you will see "Google hasn't verified this app". Click **Continue**. This is normal while the
   app is in Testing.
3. **Tick every checkbox**, including the Gmail permission, then click **Continue**.
4. You land in the chat list. Click the **new chat** icon and type another test user's Gmail address (or any email
   address) to start chatting.
5. Have the other test user sign in on another device. Messages appear instantly for both of you.

---

## Important things to know

### Google verification (needed before the public can use it)

- `gmail.modify` is a **restricted** Google scope. While the app is in **Testing**:
  - only the test users you added (max 100) can sign in, and
  - Google **expires Gmail access after 7 days**. Users see a yellow **"Reconnect Gmail"** banner and click it to
    sign in again.
- To open the app to everyone (Audience → **Publish app**), Google requires:
  1. **Your own domain** (for example `godraw.com`) verified in Google Search Console, then added to Vercel
     (Settings → Domains) and to the OAuth **Authorized domains**. Google does not accept `vercel.app` for verification.
  2. **Brand verification** of the consent screen (home page, privacy policy and terms pages already exist at
     `/privacy` and `/terms`).
  3. **Restricted scope verification**, including a yearly third-party security assessment (CASA). This takes
     weeks and may cost money.
- If you add a custom domain, also update: the Supabase **Site URL** and **Redirect URLs**, the Google **Authorized
  JavaScript origins**, and `NEXT_PUBLIC_SITE_URL`. Then redeploy.

### How delivery works

- Between two ChatIT users, messages appear instantly. Each message is also a real email in both Gmail accounts,
  filed under the **ChatIT** label. By default, chat emails are kept out of the Inbox; you can change that in
  Settings.
- People who are **not** on ChatIT receive normal emails and can reply from Gmail. Their replies appear in the chat
  the next time you have ChatIT open, because the app checks Gmail every 20 seconds while it is open.
- Gmail's own sending limits apply: about 500 recipients per day for personal Gmail accounts.

### Git branches

The live deployment was built from the branch `ccr-5c9cce75-b46qwm`. Vercel's production branch is `main`, so once
you merge this branch into `main`, every later push to `main` deploys to production automatically.
