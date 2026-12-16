import { Tags } from "lucide-react";
import { getAdminPricingConfig } from "@/services/admin.service";
import { listPricingRules } from "@/services/pricing-rule.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { PricingEditField } from "@/components/admin/pricing-edit-field";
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
  const [pricing, rules] = await Promise.all([
    getAdminPricingConfig(),
    listPricingRules().catch(() => []),
  ]);

  return (
    <div className={styles.page}>
      <PageHeader title="Pricing" />
      <p className={styles.note}>
        Price changes apply to new payments only. Historical payment records are never silently altered.
      </p>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Pricing configuration</h2>
        {pricing.length === 0 ? (
          <EmptyState icon={Tags} title="No pricing configuration" message="No pricing configuration found." />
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
                    <td className={styles.value}>
                    <PricingEditField pricingKey={row.key} value={row.value} />
                  </td>
                    <td className={styles.description}>{row.description ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Pricing rules</h2>
        <p className={styles.sectionNote}>
          Rules are resolved by highest specificity, then highest priority. Ambiguous rules (same specificity + priority) raise an error.
        </p>
        {rules.length === 0 ? (
          <EmptyState icon={Tags} title="No pricing rules" message="No pricing rules found." />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Rule key</th>
                  <th>Family</th>
                  <th>Capability</th>
                  <th>Action</th>
                  <th>Package</th>
                  <th>Price</th>
                  <th>Specificity</th>
                  <th>Priority</th>
                  <th>Active</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.id}>
                    <td className={styles.key}>{rule.rule_key}</td>
                    <td>{rule.offering_family ?? "—"}</td>
                    <td>{rule.capability ?? "—"}</td>
                    <td>{rule.action_type ?? "—"}</td>
                    <td>{rule.subscription_package ?? "—"}</td>
                    <td className={styles.value}>KSh {rule.price.toLocaleString()}</td>
                    <td>{rule.specificity}</td>
                    <td>{rule.priority}</td>
                    <td>{rule.is_active ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}