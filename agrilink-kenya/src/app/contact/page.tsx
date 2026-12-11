import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("Contact");

export default function ContactPage() {
  return (
    <InfoPage
      title="Contact us"
      description="Get in touch with the Agrilink Kenya team."
    >
      <p>
        We are here to help with account issues, listing problems, payment questions and reports of
        suspicious activity.
      </p>

      <h2>Support</h2>
      <p>
        For account or listing support, sign in and use the help page. For urgent matters, email
        support@agrilink.co.ke.
      </p>

      <h2>Reporting a listing or seller</h2>
      <p>
        If you encounter a suspicious listing or seller, use the report option on the listing page. Provide
        a clear reason and any evidence. Our moderation team reviews reports promptly.
      </p>

      <h2>Business enquiries</h2>
      <p>
        For business packages, partnerships or advertising, email business@agrilink.co.ke.
      </p>

      <h2>Response times</h2>
      <p>
        We aim to respond to support enquiries within two business days. Reports of suspected fraud are
        prioritised.
      </p>
    </InfoPage>
  );
}