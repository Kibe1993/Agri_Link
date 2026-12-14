import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("Pricing");

export default function PricingPage() {
  return (
    <InfoPage
      title="Pricing"
      description="Affordable listing fees and business packages for sellers on Agrilink Kenya."
    >
      <h2>Standard listing fee</h2>
      <p>
        The standard advertisement fee is KSh 20 per listing. This is an introductory price and may be
        adjusted as we learn what works for sellers. The fee is configurable by administrators and is not
        permanently hardcoded.
      </p>

      <h2>Individual sellers</h2>
      <ul>
        <li>Browsing: free.</li>
        <li>Account registration: free.</li>
        <li>First three launch listings: optionally free during acquisition testing.</li>
        <li>Standard additional listing: KSh 20.</li>
        <li>Featured listing: optional paid upgrade for increased visibility.</li>
      </ul>

      <h2>Business packages</h2>
      <p>
        Business packages are available for regular sellers and businesses. Packages are not finalised until
        we validate customer demand. Businesses are not forced into subscriptions simply to try the platform.
      </p>
      <ul>
        <li>Starter Business: monthly listing allowance.</li>
        <li>Growth Business: larger allowance and business profile.</li>
        <li>Premium Business: greater visibility and promotional tools.</li>
      </ul>

      <h2>Listing credits</h2>
      <p>
        Credits let you publish listings without paying per advertisement. Buy a bundle to top up and
        consume credits as you create listings.
      </p>

      <h2>Featured listings</h2>
      <p>
        Eligible sellers can pay for increased visibility on the homepage, category pages and search
        results. Sponsored placements are clearly labelled and cannot override safety moderation.
      </p>
    </InfoPage>
  );
}