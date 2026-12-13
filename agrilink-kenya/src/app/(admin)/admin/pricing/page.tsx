import { getAdminPricingConfig } from "@/services/admin.service";
import styles from "./page.module.css";

const keyLabels: Record<string, string> = {
  listing_fee_standard: "Standard listing fee",
  listing_renewal_fee: "Listing renewal fee",
  featured_upgrade: "Featured upgrade",
  listing_duration_days: "Listing duration (days)",
  package_starter: "Starter business package",
  package_growth: "Growth business package",
  package_premium: "Premium business package",
};

export default async function AdminPricingPage() {
  const pricing = await getAdminPricingConfig();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Pricing</h1>
      <p className={styles.note}>
        Price changes apply to new payments only. Historical payment records are never silently altered.
      </p>

      {pricing.length === 0 ? (
        <p className={styles.empty}>No pricing configuration found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Setting</th>
                <th>Key</th>
                <th>Value</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {pricing.map((row) => (
                <tr key={row.key}>
                  <td>{keyLabels[row.key] ?? row.key}</td>
                  <td className={styles.key}>{row.key}</td>
                  <td className={styles.value}>{row.value}</td>
                  <td className={styles.description}>{row.description ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}