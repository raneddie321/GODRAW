import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Terms of Service — GoDraw" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="30 November 2026">
      <p>By using GoDraw you agree to these terms.</p>
      <h2>The service</h2>
      <p>
        GoDraw provides a chat interface on top of your Gmail account. Messages you send are delivered as emails from
        your address, so Gmail&apos;s own sending limits and policies apply to them.
      </p>
      <h2>Acceptable use</h2>
      <ul>
        <li>Don&apos;t use GoDraw to send spam, bulk unsolicited messages, or unlawful content.</li>
        <li>Don&apos;t attempt to access chats or data that aren&apos;t yours.</li>
        <li>You are responsible for the messages and files you send.</li>
      </ul>
      <h2>Availability</h2>
      <p>
        GoDraw is provided “as is”, without warranties. Delivery depends on Gmail and other third-party services that may
        be unavailable at times.
      </p>
      <h2>Termination</h2>
      <p>You can delete your account at any time from Settings. We may suspend accounts that violate these terms.</p>
    </LegalPage>
  );
}
