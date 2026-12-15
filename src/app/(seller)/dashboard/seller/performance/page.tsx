import Link from "next/link";
import { Eye, MousePointerClick, TrendingUp, Package } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSellerListings } from "@/services/listing.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export default async function PerformancePage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Listing performance</h1>
        <p className={styles.subtitle}>Complete your profile to view performance.</p>
      </div>
    );
  }

  const listings = await getSellerListings(session);
  const totalViews = listings.reduce((sum, l) => sum + l.views_count, 0);
  const activeListings = listings.filter((l) => l.status === "active");
  const sortedByViews = [...listings].sort((a, b) => b.views_count - a.views_count);

  return (
    <div className={styles.page}>
      <PageHeader title="Listing performance" />
      <p className={styles.note}>
        Views and contact clicks indicate interest, not completed sales. A sale is only confirmed when you mark a listing as sold.
      </p>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <Eye className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{totalViews}</p>
            <p className={styles.statLabel}>Total views</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <TrendingUp className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{activeListings.length}</p>
            <p className={styles.statLabel}>Active listings</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <MousePointerClick className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{listings.filter((l) => l.status === "sold").length}</p>
            <p className={styles.statLabel}>Marked sold</p>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Most viewed listings</h2>
        {sortedByViews.length === 0 ? (
          <EmptyState icon={Package} title="No listings yet" />
        ) : (
          <ul className={styles.list}>
            {sortedByViews.slice(0, 10).map((listing) => (
              <li key={listing.id} className={styles.listItem}>
                <Link href={`/listings/${listing.slug}`} className={styles.listingLink}>{listing.title}</Link>
                <div className={styles.listMeta}>
                  <span className={styles.views}>{listing.views_count} views</span>
                  <span className={`${styles.statusBadge} ${styles[`status_${listing.status}`] ?? ""}`}>
                    {listing.status.replace(/_/g, " ")}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}