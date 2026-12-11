import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("About");

export default function AboutPage() {
  return (
    <InfoPage
      title="About Agrilink Kenya"
      description="An agricultural trading marketplace connecting Kenyan farmers, traders, buyers and agricultural businesses."
    >
      <p>
        Agrilink Kenya is a general agricultural marketplace built for Kenya. We help individuals, farmers,
        traders, suppliers and agricultural businesses advertise products and services, and help buyers find
        what they need without depending entirely on brokers.
      </p>

      <h2>What we do</h2>
      <p>
        The platform supports agricultural produce, livestock, poultry, dairy and animal products, farm
        equipment and machinery, agricultural inputs and agricultural services. Sellers create advertisements,
        pay an affordable listing fee, and buyers discover and contact them directly.
      </p>

      <h2>What we are not</h2>
      <ul>
        <li>We are not a social network.</li>
        <li>We are not a farming-management application.</li>
        <li>We are not an online supermarket.</li>
        <li>We do not hold buyer funds, guarantee transactions or arrange deliveries in the first release.</li>
      </ul>

      <h2>Our goal</h2>
      <p>
        To make agricultural products easier to discover than on general social networks, generate recurring
        revenue from affordable listing fees, and establish trust through structured information, moderation
        and seller accountability.
      </p>
    </InfoPage>
  );
}