import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Privacy Policy — ChatIT" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="30 November 2026">
      <p>
        ChatIT is a messaging app that delivers your messages through your own Gmail account. This policy explains what
        data we access, why, and how you stay in control.
      </p>
      <h2>Your account</h2>
      <p>
        You sign in to ChatIT with your RanEddie ID, which is provided through Clerk under the RanEddie Privacy Policy.
        ChatIT stores the identifier of your RanEddie ID, your ChatIT ID, and the display name, photo and status you set.
        Other people only see your ChatIT ID, name, photo and status — never your email address.
      </p>
      <h2>Data we access from Google</h2>
      <ul>
        <li>Your Gmail address, to deliver your messages from your mailbox.</li>
        <li>
          Gmail access (scope <code>gmail.modify</code>) to send chat messages as emails from your address, to read new
          emails that belong to your chats (replies to chat emails and mail exchanged with your 1:1 chat contacts), and
          to label chat emails with a “ChatIT” label and optionally move them out of your inbox.
        </li>
      </ul>
      <p>
        ChatIT ignores emails that are not part of a chat. We never delete your email, never read it for advertising,
        and never sell or share your data.
      </p>
      <h2>Data we store</h2>
      <ul>
        <li>Your profile and settings.</li>
        <li>Chat messages and attachments that belong to your conversations, so they can be shown in the app.</li>
        <li>Google OAuth tokens, encrypted with AES-256-GCM, used only to call the Gmail API for you.</li>
      </ul>
      <h2>Google API Services User Data Policy</h2>
      <p>
        ChatIT&apos;s use and transfer of information received from Google APIs adheres to the Google API Services User
        Data Policy, including the Limited Use requirements.
      </p>
      <h2>Your controls</h2>
      <ul>
        <li>Delete chats or clear messages at any time from the app.</li>
        <li>Delete your account from Settings — this revokes Gmail access and deletes your profile and tokens.</li>
        <li>Revoke access at any time at myaccount.google.com/permissions.</li>
      </ul>
      <h2>Contact</h2>
      <p>Questions about privacy? Contact the operator of this ChatIT deployment.</p>
    </LegalPage>
  );
}
