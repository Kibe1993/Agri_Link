import { InfoPage, infoMetadata } from "@/components/info-page";

export const metadata = infoMetadata("Safety guidelines");

export default function SafetyPage() {
  return (
    <InfoPage
      title="Safety guidelines"
      description="Stay safe when buying and selling agricultural products on Agrilink Kenya."
    >
      <h2>Before you trade</h2>
      <ul>
        <li>Check the seller&apos;s profile, location and listing history.</li>
        <li>Compare prices across similar listings.</li>
        <li>Ask clear questions about quantity, quality, condition and availability.</li>
        <li>Request recent photographs if the listing images are old or unclear.</li>
      </ul>

      <h2>Meeting in person</h2>
      <ul>
        <li>Meet in safe, public locations during daylight hours.</li>
        <li>Bring a trusted companion when inspecting livestock or large quantities.</li>
        <li>Inspect the product carefully before paying.</li>
        <li>For livestock, check health, age and condition against the listing description.</li>
      </ul>

      <h2>Payments</h2>
      <ul>
        <li>Do not pay in full before inspecting the product unless you trust the seller.</li>
        <li>Use traceable payment methods where possible.</li>
        <li>Keep records of your transactions and communications.</li>
      </ul>

      <h2>What a verified badge means</h2>
      <p>
        A verified badge confirms a seller&apos;s business identity. It does not guarantee that any specific
        animal, crop or piece of equipment has been physically inspected. Always inspect products before
        paying.
      </p>

      <h2>Report problems</h2>
      <p>
        If a listing is misleading, a seller is unresponsive or you suspect fraud, report the listing from
        its detail page. You can also contact us through the help page.
      </p>
    </InfoPage>
  );
}
