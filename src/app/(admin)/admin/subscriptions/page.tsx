import { Package, Coins } from "lucide-react";
import { getAdminSubscriptions, getAdminCredits } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminSubscriptionsPage() {
  const [subscriptions, credits] = await Promise.all([
    getAdminSubscriptions(),
    getAdminCredits(),
  ]);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Subscriptions & Credits"
        description={`${subscriptions.length} subscription(s), ${credits.length} credit bundle(s).`}
      />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Subscriptions</h2>
        {subscriptions.length === 0 ? (
          <EmptyState icon={Package} title="No subscriptions" message="No active or past subscriptions." />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Package</th>
                  <th>Status</th>
                  <th>Owner</th>
                  <th>Listings used</th>
                  <th>Starts</th>
                  <th>Expires</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => {
                  const used = sub.included_listings - sub.remaining_listings;
                  const pct = sub.included_listings > 0 ? (used / sub.included_listings) * 100 : 0;
                  return (
                    <tr key={sub.id}>
                      <td>{sub.package}</td>
                      <td>
                        <span
                          className={`${styles.badge} ${
                            sub.status === "active"
                              ? styles.badgeActive
                              : sub.status === "cancelled"
                                ? styles.badgeCancelled
                                : styles.badgeExpired
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td>{sub.organisation_name ?? sub.profile_name ?? "—"}</td>
                      <td>
                        <div className={styles.usageBar}>
                          <div className={styles.usageTrack}>
                            <div className={styles.usageFill} style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                          <span className={styles.usageText}>
                            {used}/{sub.included_listings}
                          </span>
                        </div>
                      </td>
                      <td>{new Date(sub.starts_at).toLocaleDateString()}</td>
                      <td>{new Date(sub.expires_at).toLocaleDateString()}</td>
                      <td>{new Date(sub.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Listing credits</h2>
        {credits.length === 0 ? (
          <EmptyState icon={Coins} title="No credits" message="No credit bundles purchased." />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Owner</th>
                  <th>Purchased</th>
                  <th>Remaining</th>
                  <th>Used</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {credits.map((credit) => {
                  const used = credit.credits_purchased - credit.credits_remaining;
                  const pct = credit.credits_purchased > 0 ? (used / credit.credits_purchased) * 100 : 0;
                  return (
                    <tr key={credit.id}>
                      <td>{credit.profile_name ?? "—"}</td>
                      <td>{credit.credits_purchased}</td>
                      <td>{credit.credits_remaining}</td>
                      <td>
                        <div className={styles.usageBar}>
                          <div className={styles.usageTrack}>
                            <div className={styles.usageFill} style={{ width: `${Math.min(pct, 100)}%` }} />
                          </div>
                          <span className={styles.usageText}>
                            {used}/{credit.credits_purchased}
                          </span>
                        </div>
                      </td>
                      <td>{new Date(credit.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}