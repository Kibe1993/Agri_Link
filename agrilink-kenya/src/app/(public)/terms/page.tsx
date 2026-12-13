import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("Terms and conditions");

export default function TermsPage() {
  return (
    <InfoPage
      title="Terms and conditions"
      description="The terms governing use of Agrilink Kenya."
      lastUpdated="11 December 2026"
    >
      <h2>1. Acceptance of terms</h2>
      <p>
        By accessing or using Agrilink Kenya, you agree to be bound by these terms. If you do not agree, do
        not use the platform.
      </p>

      <h2>2. The service</h2>
      <p>
        Agrilink Kenya is a marketplace that facilitates discovery and communication between sellers and
        buyers of agricultural products and services. The platform does not hold buyer funds, guarantee
        transactions, inspect products or arrange deliveries.
      </p>

      <h2>3. Seller responsibilities</h2>
      <ul>
        <li>Listings must be accurate and relate to genuine products or services you can supply.</li>
        <li>You must not advertise regulated products without required compliance.</li>
        <li>You are responsible for arranging payment, collection or delivery with the buyer.</li>
        <li>Listing fees are payable before publication.</li>
      </ul>

      <h2>4. Buyer responsibilities</h2>
      <ul>
        <li>You are responsible for inspecting products before paying.</li>
        <li>The platform is not liable for the quality, safety or delivery of products.</li>
        <li>Do not attempt to defraud sellers or circumvent listing fees.</li>
      </ul>

      <h2>5. Moderation</h2>
      <p>
        Agrilink Kenya reserves the right to review, reject, suspend or remove any listing that violates
        these terms or is misleading, illegal or harmful.
      </p>

      <h2>6. Payments</h2>
      <p>
        Listing fees are collected through M-Pesa. Fees are non-refundable except where required by law or
        where a listing was not published due to a platform error.
      </p>

      <h2>7. Liability</h2>
      <p>
        Agrilink Kenya is not a party to any transaction between buyers and sellers and accepts no liability
        for losses arising from such transactions.
      </p>

      <h2>8. Changes to terms</h2>
      <p>
        We may update these terms from time to time. Continued use of the platform after changes constitutes
        acceptance of the updated terms.
      </p>
    </InfoPage>
  );
}