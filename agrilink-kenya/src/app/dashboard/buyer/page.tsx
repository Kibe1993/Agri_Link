import Link from "next/link";
import { FileText, Heart, MessageSquare } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getMyBuyerRequests } from "@/services/buyer-request.service";
import { getSavedListings, getContactedSellers } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";
import styles from "./page.module.css";

export default async function BuyerOverviewPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Buyer dashboard</h1>
        <p className={styles.subtitle}>Complete your profile to start using the buyer dashboard.</p>
        <Link href="/onboarding" className={styles.cta}>Complete onboarding</Link>
      </div>
    );
  }

  const [requests, savedListings, contacted] = await Promise.all([
    getMyBuyerRequests(session),
    getSavedListings(session),
    getContactedSellers(session),
  ]);

  const activeRequests = requests.filter((r) => r.status === "active");

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Overview</h1>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <FileText className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{activeRequests.length}</p>
            <p className={styles.statLabel}>Active requests</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Heart className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{savedListings.length}</p>
            <p className={styles.statLabel}>Saved listings</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <MessageSquare className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{contacted.length}</p>
            <p className={styles.statLabel}>Sellers contacted</p>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Recent buyer requests</h2>
          <Link href="/dashboard/buyer/requests" className={styles.sectionLink}>Manage</Link>
        </div>
        {requests.length === 0 ? (
          <p className={styles.empty}>You have not posted any buyer requests yet.</p>
        ) : (
          <ul className={styles.requestList}>
            {requests.slice(0, 5).map((request) => (
              <li key={request.id} className={styles.requestItem}>
                <span className={styles.requestTitle}>{request.title}</span>
                <span className={`${styles.statusBadge} ${styles[`status_${request.status}`] ?? ""}`}>
                  {request.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Saved listings</h2>
          <Link href="/dashboard/buyer/saved" className={styles.sectionLink}>View all</Link>
        </div>
        {savedListings.length === 0 ? (
          <p className={styles.empty}>No saved listings yet.</p>
        ) : (
          <div className={styles.grid}>
            {savedListings.slice(0, 4).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}