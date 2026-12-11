import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("Privacy policy");

export default function PrivacyPage() {
  return (
    <InfoPage
      title="Privacy policy"
      description="How Agrilink Kenya collects, uses and protects your information."
      lastUpdated="11 December 2026"
    >
      <h2>Information we collect</h2>
      <ul>
        <li>Account information: full name, email address, telephone number, county and locality.</li>
        <li>Business information: business name, description, contact details and location, where provided.</li>
        <li>Listing information: product details, photographs, prices and locations.</li>
        <li>Payment information: M-Pesa transaction references and payment status. We do not store full payment credentials.</li>
        <li>Usage information: listing views, contact clicks and activity logs.</li>
      </ul>

      <h2>How we use your information</h2>
      <ul>
        <li>To create and manage your account and listings.</li>
        <li>To process listing fee payments.</li>
        <li>To moderate listings and enforce our terms.</li>
        <li>To improve search, discovery and the platform generally.</li>
      </ul>

      <h2>Sharing your information</h2>
      <p>
        We do not sell your personal information. Listing details you publish are publicly visible. Contact
        details are shown to other users only according to your configured contact preferences. We share
        data with payment providers (Safaricom Daraja) solely to process payments.
      </p>

      <h2>Data security</h2>
      <p>
        We use Supabase PostgreSQL with row-level security, Clerk for authentication, and server-side
        validation. Secret keys are never exposed to the browser. Administrative actions are recorded in
        audit logs.
      </p>

      <h2>Your rights</h2>
      <p>
        You may update your profile information at any time. You may request deletion of your account and
        associated data by contacting support. Certain records, such as payment history, may be retained as
        required by law.
      </p>

      <h2>Kenyan data protection</h2>
      <p>
        We assess applicable Kenyan data-protection obligations and aim to comply. For specific concerns,
        contact support@agrilink.co.ke.
      </p>
    </InfoPage>
  );
}