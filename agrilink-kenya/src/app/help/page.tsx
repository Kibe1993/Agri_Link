import Link from "next/link";
import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("Help");

export default function HelpPage() {
  return (
    <InfoPage
      title="Help"
      description="Answers to common questions about using Agrilink Kenya."
    >
      <h2>Creating a listing</h2>
      <p>
        Sign in, complete your profile, then open the seller dashboard and choose Create listing. Select a
        category, enter your product details, upload photographs, set your price and location, preview the
        advertisement, then pay the listing fee through M-Pesa.
      </p>

      <h2>Paying the listing fee</h2>
      <p>
        Listing fees are paid through M-Pesa STK Push. After you confirm payment, you receive an M-Pesa
        prompt on your phone. Approve the prompt to complete payment. Your listing is published after
        payment verification and any required moderation.
      </p>

      <h2>Editing or removing a listing</h2>
      <p>
        Open My listings in the seller dashboard. You can edit, mark sold, pause, renew or delete your
        listings. Deletion requires confirmation.
      </p>

      <h2>Buyer requests</h2>
      <p>
        If you are looking for a specific product, post a buyer request from the buyer dashboard or the
        buyer requests page. Sellers who can supply what you need will contact you directly.
      </p>

      <h2>Saving listings</h2>
      <p>
        Sign in and use the save option on any listing. Saved listings appear in your buyer dashboard.
      </p>

      <h2>Contacting a seller</h2>
      <p>
        Open a listing and use the telephone or WhatsApp button. The platform records that you contacted the
        seller but does not track whether a sale was completed.
      </p>

      <h2>Still need help?</h2>
      <p>
        See the <Link href="/safety">safety guidelines</Link> or <Link href="/contact">contact us</Link>.
      </p>
    </InfoPage>
  );
}