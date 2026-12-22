import { InfoPage, infoMetadata } from "@/components/info-page";
import { FooterLinksAccordion } from "@/components/footer-links-accordion";

export const metadata = infoMetadata("How it works");

export default function HowItWorksPage() {
  return (
    <InfoPage
      title="How it works"
      description="Three simple steps to buy or sell agricultural products on Agrilink Kenya."
    >
      <h2>For sellers</h2>
      <ol>
        <li>Register an account and complete your profile.</li>
        <li>Create an advertisement for your product or service, upload photographs and enter details.</li>
        <li>Pay the listing fee through M-Pesa.</li>
        <li>Your listing is reviewed and published.</li>
        <li>Buyers discover your advertisement and contact you directly.</li>
        <li>You negotiate payment, collection or delivery independently.</li>
      </ol>

      <h2>For buyers</h2>
      <ol>
        <li>Browse the marketplace without registering.</li>
        <li>Search by category, location, price and availability.</li>
        <li>Open the listing and contact the seller by telephone or WhatsApp.</li>
        <li>Create an account to save listings or post a buyer request.</li>
      </ol>

      <h2>Important</h2>
      <p>
        Agrilink facilitates discovery and communication. We do not hold buyer funds, guarantee transactions
        or arrange deliveries. Always inspect products before paying and meet in safe locations.
      </p>

      <h2>Explore more</h2>
      <p>Find what you need across Agrilink Kenya:</p>
      <FooterLinksAccordion />
    </InfoPage>
  );
}