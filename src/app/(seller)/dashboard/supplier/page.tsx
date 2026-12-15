import Link from "next/link";
import { Package, Eye, CreditCard, Coins, BadgeCheck, Store } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSupplierProfile, getSupplierProducts, getSupplierStats } from "@/services/supplier.service";
import { getCredits } from "@/services/credit.service";
import { getBusinessProfile } from "@/services/profile.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

const verificationLabels: Record<string, { text: string; className: string | undefined }> = {
  verified: { text: "Verified", className: styles.verifiedBadge },
  pending: { text: "Verification pending", className: styles.pendingBadge },
  pending_verification: { text: "Verification pending", className: styles.pendingBadge },
  rejected: { text: "Verification rejected", className: styles.rejectedBadge },
  unverified: { text: "Not verified", className: styles.pendingBadge },
  suspended: { text: "Suspended", className: styles.rejectedBadge },
};

export default async function SupplierOverviewPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Supplier dashboard</h1>
        <p className={styles.subtitle}>Complete your profile to start supplying agricultural inputs.</p>
        <Button as="link" href="/onboarding" variant="primary">Complete onboarding</Button>
      </div>
    );
  }

  const [supplierProfile, products, stats, credits, businessProfile] = await Promise.all([
    getSupplierProfile(session.profile.id),
    getSupplierProducts(session),
    getSupplierStats(session),
    getCredits(session),
    getBusinessProfile(session.profile.id),
  ]);

  if (!supplierProfile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Supplier dashboard</h1>
        <p className={styles.subtitle}>You need the supplier capability to access this dashboard.</p>
        <Button as="link" href="/onboarding" variant="primary">Complete onboarding</Button>
      </div>
    );
  }

  const verification = businessProfile
    ? verificationLabels[businessProfile.verification_status] ?? verificationLabels.unverified
    : null;

  return (
    <div className={styles.page}>
      <PageHeader title="Overview" description="Track your agricultural inputs, views, payments, and credits." />

      {verification && (
        <div className={styles.verificationBar}>
          <BadgeCheck className={styles.verificationIcon} />
          <span className={verification.className}>{verification.text}</span>
          {businessProfile?.verification_status !== "verified" && (
            <span className={styles.verificationNote}>
              A verified badge confirms your business identity, not that individual products have been inspected.
            </span>
          )}
        </div>
      )}

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <Package className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.active}</p>
            <p className={styles.statLabel}>Active products</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Eye className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.totalViews}</p>
            <p className={styles.statLabel}>Total views</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.pending}</p>
            <p className={styles.statLabel}>Pending products</p>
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
          <h2 className={styles.sectionTitle}>Recent products</h2>
          <Link href="/dashboard/supplier/listings" className={styles.sectionLink}>View all</Link>
        </div>
        {products.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No products yet"
            message="List your first agricultural input — fertilisers, feeds, equipment, sprayers, tools."
            action={<Button as="link" href="/dashboard/sell" variant="primary">Add a product</Button>}
          />
        ) : (
          <ul className={styles.list}>
            {products.slice(0, 5).map((product) => (
              <li key={product.id} className={styles.listItem}>
                <Link href={`/listings/${product.slug}`} className={styles.listingLink}>{product.title}</Link>
                <span className={`${styles.statusBadge} ${styles[`status_${product.status}`] ?? ""}`}>
                  {product.status.replace(/_/g, " ")}
                </span>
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
          <Button as="link" href="/dashboard/sell" variant="primary">Add a product</Button>
          <Button as="link" href="/dashboard/seller/credits" variant="secondary">Buy credits</Button>
          <Button as="link" href={`/suppliers/${session.profile.id}`} variant="secondary">View storefront</Button>
        </div>
        {stats.pending > 0 && (
          <p className={styles.note}>{stats.pending} product(s) awaiting payment or review.</p>
        )}
        {stats.expired > 0 && (
          <p className={styles.note}>{stats.expired} product(s) expired.</p>
        )}
      </section>
    </div>
  );
}