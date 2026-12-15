import Link from "next/link";
import { ListPlus, Eye, CreditCard, Coins, BadgeCheck, Package } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSellerListings } from "@/services/listing.service";
import { getSellerPayments } from "@/services/payment.service";
import { getCredits } from "@/services/credit.service";
import { getBusinessProfile } from "@/services/profile.service";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

const verificationLabels: Record<string, { text: string; className: string | undefined }> = {
  verified: { text: "Verified", className: styles.verifiedBadge },
  pending: { text: "Verification pending", className: styles.pendingBadge },
  rejected: { text: "Verification rejected", className: styles.rejectedBadge },
};

export default async function SellerOverviewPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Seller dashboard</h1>
        <p className={styles.subtitle}>Complete your profile to start selling.</p>
        <Link href="/onboarding" className={styles.cta}>Complete onboarding</Link>
      </div>
    );
  }

  const [listings, payments, credits, businessProfile] = await Promise.all([
    getSellerListings(session),
    getSellerPayments(session),
    getCredits(session),
    getBusinessProfile(session.profile.id),
  ]);

  const activeListings = listings.filter((l) => l.status === "active");
  const pendingListings = listings.filter((l) => l.status === "pending_review" || l.status === "awaiting_payment");
  const expiredListings = listings.filter((l) => l.status === "expired");
  const totalViews = listings.reduce((sum, l) => sum + l.views_count, 0);
  const successfulPayments = payments.filter((p) => p.status === "successful");
  const verification = businessProfile ? verificationLabels[businessProfile.verification_status] : null;

  return (
    <div className={styles.page}>
      <PageHeader title="Overview" description="Track your listings, views, payments, and credits." />

      {verification && (
        <div className={styles.verificationBar}>
          <BadgeCheck className={styles.verificationIcon} />
          <span className={verification.className}>{verification.text}</span>
          {businessProfile?.verification_status !== "verified" && (
            <span className={styles.verificationNote}>
              A verified badge confirms your business identity, not that individual listings have been inspected.
            </span>
          )}
        </div>
      )}

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <ListPlus className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{activeListings.length}</p>
            <p className={styles.statLabel}>Active listings</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Eye className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{totalViews}</p>
            <p className={styles.statLabel}>Total views</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{successfulPayments.length}</p>
            <p className={styles.statLabel}>Successful payments</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Coins className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{credits.totalRemaining}</p>
            <p className={styles.statLabel}>Available credits</p>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Recent listings</h2>
          <Link href="/dashboard/seller/listings" className={styles.sectionLink}>View all</Link>
        </div>
        {listings.length === 0 ? (
          <EmptyState icon={Package} title="No listings yet" message="Create your first listing to start selling on Agrilink." action={<Link href="/dashboard/sell" className={styles.actionBtn}>Create a listing</Link>} />
        ) : (
          <ul className={styles.list}>
            {listings.slice(0, 5).map((listing) => (
              <li key={listing.id} className={styles.listItem}>
                <Link href={`/listings/${listing.slug}`} className={styles.listingLink}>{listing.title}</Link>
                <StatusBadge status={listing.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Quick actions</h2>
        </div>
        <div className={styles.actions}>
          <Button as="link" href="/dashboard/sell" variant="primary">Create a listing</Button>
          <Link href="/dashboard/seller/credits" className={styles.actionBtnSecondary}>Buy credits</Link>
        </div>
        {pendingListings.length > 0 && (
          <p className={styles.note}>{pendingListings.length} listing(s) awaiting payment or review.</p>
        )}
        {expiredListings.length > 0 && (
          <p className={styles.note}>{expiredListings.length} listing(s) expired.</p>
        )}
      </section>
    </div>
  );
}