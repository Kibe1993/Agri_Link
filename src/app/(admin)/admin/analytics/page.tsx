import { getAdminMarketplaceAnalytics } from "@/services/admin.service";
import { getAnalyticsOverview } from "@/services/analytics.service";

import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [marketplace, overview] = await Promise.all([
    getAdminMarketplaceAnalytics(),
    getAnalyticsOverview().catch(() => null),
  ]);

  return (
    <div className={styles.page}>
      <PageHeader title="Marketplace analytics" description="Platform-wide statistics for all entity types." />

      {overview && (
        <>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Acquisition</h2>
            <div className={styles.stats}>
              <StatCard label="Total users" value={overview.acquisition.totalUsers} />
              <StatCard label="Total sellers" value={overview.acquisition.totalSellers} />
              <StatCard label="Total buyers" value={overview.acquisition.totalBuyers} />
              <StatCard label="New users (30d)" value={overview.acquisition.newUsers30d} />
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Marketplace</h2>
            <div className={styles.stats}>
              <StatCard label="Active listings" value={overview.marketplace.activeListings} />
              <StatCard label="Pending moderation" value={overview.marketplace.pendingModeration} />
              <StatCard label="Expired listings" value={overview.marketplace.expiredListings} />
              <StatCard
                label="Categories"
                value={Object.keys(overview.marketplace.listingsByCategory).length}
              />
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Engagement</h2>
            <div className={styles.stats}>
              <StatCard label="Total views" value={overview.engagement.totalViews} />
              <StatCard label="Total contacts" value={overview.engagement.totalContacts} />
              <StatCard label="Total favorites" value={overview.engagement.totalFavorites} />
              <StatCard label="Active buyer requests" value={overview.engagement.activeBuyerRequests} />
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Revenue</h2>
            <div className={styles.stats}>
              <StatCard
                label="Gross revenue"
                value={overview.revenue.grossRevenue}
                prefix="KES "
              />
              <StatCard
                label="Net revenue"
                value={overview.revenue.netRevenue}
                prefix="KES "
              />
              <StatCard label="Reversals" value={overview.revenue.reversals} />
              <StatCard label="Failed payments" value={overview.revenue.failedPayments} />
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Liquidity</h2>
            <div className={styles.stats}>
              <StatCard label="Active sellers" value={overview.liquidity.activeSellers} />
              <StatCard label="Active buyers" value={overview.liquidity.activeBuyers} />
              <StatCard
                label="Avg enquiries/listing"
                value={overview.liquidity.avgEnquiriesPerListing}
              />
              <StatCard
                label="Conversion rate"
                value={
                  overview.engagement.totalViews > 0
                    ? Number(
                        ((overview.engagement.totalContacts / overview.engagement.totalViews) * 100).toFixed(2),
                      )
                    : 0
                }
                suffix="%"
              />
            </div>
          </section>

          {Object.keys(overview.marketplace.listingsByCategory).length > 0 && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Listings by category</h2>
              <div className={styles.categoryList}>
                {Object.entries(overview.marketplace.listingsByCategory)
                  .sort((a, b) => b[1] - a[1])
                  .map(([category, count]) => (
                    <div key={category} className={styles.categoryItem}>
                      <span className={styles.categoryName}>{category}</span>
                      <span className={styles.categoryCount}>{count}</span>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Organisations</h2>
        <div className={styles.stats}>
          <StatCard label="Total organisations" value={marketplace.totalOrganisations} />
          <StatCard label="Verified organisations" value={marketplace.verifiedOrganisations} />
          <StatCard label="Pending verifications" value={marketplace.pendingVerifications} />
          <StatCard label="Active subscriptions" value={marketplace.activeSubscriptions} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Professional services</h2>
        <div className={styles.stats}>
          <StatCard label="Total service offerings" value={marketplace.totalServiceOfferings} />
          <StatCard label="Active service offerings" value={marketplace.activeServiceOfferings} />
          <StatCard label="Total service enquiries" value={marketplace.totalServiceEnquiries} />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Institutional offers</h2>
        <div className={styles.stats}>
          <StatCard label="Total institutional offerings" value={marketplace.totalInstitutionalOfferings} />
          <StatCard label="Active institutional offerings" value={marketplace.activeInstitutionalOfferings} />
          <StatCard label="Total institutional enquiries" value={marketplace.totalInstitutionalEnquiries} />
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  prefix = "",
  suffix = "",
}: {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
}) {
  return (
    <div className={styles.statCard}>
      <p className={styles.statValue}>
        {prefix}
        {value.toLocaleString()}
        {suffix}
      </p>
      <p className={styles.statLabel}>{label}</p>
    </div>
  );
}