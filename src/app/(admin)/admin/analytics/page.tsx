import { getAdminMarketplaceAnalytics } from "@/services/admin.service";
import type { AdminMarketplaceAnalytics } from "@/services/admin.service";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const analytics = await getAdminMarketplaceAnalytics();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Marketplace analytics</h1>
        <p className={styles.subtitle}>Platform-wide statistics for all entity types.</p>
      </header>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Organisations</h2>
        <div className={styles.stats}>
          <StatCard label="Total organisations" value={analytics.totalOrganisations} />
          <StatCard label="Verified organisations" value={analytics.verifiedOrganisations} />
          <StatCard label="Pending verifications" value={analytics.pendingVerifications} />
          <StatCard label="Active subscriptions" value={analytics.activeSubscriptions} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Professional services</h2>
        <div className={styles.stats}>
          <StatCard label="Total service offerings" value={analytics.totalServiceOfferings} />
          <StatCard label="Active service offerings" value={analytics.activeServiceOfferings} />
          <StatCard label="Total service enquiries" value={analytics.totalServiceEnquiries} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Institutional offers</h2>
        <div className={styles.stats}>
          <StatCard label="Total institutional offerings" value={analytics.totalInstitutionalOfferings} />
          <StatCard label="Active institutional offerings" value={analytics.activeInstitutionalOfferings} />
          <StatCard label="Total institutional enquiries" value={analytics.totalInstitutionalEnquiries} />
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className={styles.statCard}>
      <p className={styles.statValue}>{value.toLocaleString()}</p>
      <p className={styles.statLabel}>{label}</p>
    </div>
  );
}