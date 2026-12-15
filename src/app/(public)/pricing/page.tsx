import { InfoPage, infoMetadata } from "@/components/info-page";
import { resolvePrice } from "@/services/pricing-rule.service";

export const metadata = infoMetadata("Pricing");

export default async function PricingPage() {
  let listingFee: number | null = null;
  let featuredFee: number | null = null;
  let starterPrice: number | null = null;
  let growthPrice: number | null = null;
  let premiumPrice: number | null = null;

  try {
    listingFee = await resolvePrice("physical_product", null, "listing_fee");
  } catch {
    listingFee = null;
  }

  try {
    featuredFee = await resolvePrice("physical_product", null, "featured_upgrade");
  } catch {
    featuredFee = null;
  }

  try {
    starterPrice = await resolvePrice("physical_product", "business_seller", "subscription", null, null, "starter");
  } catch {
    starterPrice = null;
  }

  try {
    growthPrice = await resolvePrice("physical_product", "business_seller", "subscription", null, null, "growth");
  } catch {
    growthPrice = null;
  }

  try {
    premiumPrice = await resolvePrice("physical_product", "business_seller", "subscription", null, null, "premium");
  } catch {
    premiumPrice = null;
  }

  return (
    <InfoPage
      title="Pricing"
      description="Affordable listing fees and business packages for sellers on Agrilink Kenya."
    >
      <h2>Standard listing fee</h2>
      <p>
        The standard advertisement fee is{" "}
        <strong>KSh {listingFee != null ? listingFee.toLocaleString() : "—"}</strong> per listing.
        The fee is configurable by administrators and is resolved dynamically from the pricing engine.
      </p>

      <h2>Individual sellers</h2>
      <ul>
        <li>Browsing: free.</li>
        <li>Account registration: free.</li>
        <li>First three launch listings: optionally free during acquisition testing.</li>
        <li>Standard additional listing: KSh {listingFee != null ? listingFee.toLocaleString() : "—"}.</li>
        <li>Featured listing: optional paid upgrade for increased visibility
          {featuredFee != null && ` (KSh ${featuredFee.toLocaleString()})`}.</li>
      </ul>

      <h2>Business packages</h2>
      <p>
        Business packages are available for regular sellers and businesses. Packages are not finalised until
        we validate customer demand. Businesses are not forced into subscriptions simply to try the platform.
      </p>
      <ul>
        <li>Starter Business: monthly listing allowance
          {starterPrice != null && ` — KSh ${starterPrice.toLocaleString()}/month`}.</li>
        <li>Growth Business: larger allowance and business profile
          {growthPrice != null && ` — KSh ${growthPrice.toLocaleString()}/month`}.</li>
        <li>Premium Business: greater visibility and promotional tools
          {premiumPrice != null && ` — KSh ${premiumPrice.toLocaleString()}/month`}.</li>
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