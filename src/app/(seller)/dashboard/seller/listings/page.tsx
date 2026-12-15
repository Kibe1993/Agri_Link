import Link from "next/link";
import { Package } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSellerListings } from "@/services/listing.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export default async function MyListingsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>My listings</h1>
        <p className={styles.subtitle}>Complete your profile to manage listings.</p>
      </div>
    );
  }

  const listings = await getSellerListings(session);

  return (
    <div className={styles.page}>
      <PageHeader
        title="My listings"
        primaryAction={<Button as="link" href="/dashboard/sell" variant="primary">Create listing</Button>}
      />

      {listings.length === 0 ? (
        <EmptyState icon={Package} title="No listings yet" message="Create your first agricultural advertisement." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Status</th>
                <th>Views</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr key={listing.id}>
                  <td className={styles.productCell}>
                    <Link href={`/listings/${listing.slug}`} className={styles.productLink}>
                      {listing.title}
                    </Link>
                    <span className={styles.reference}>{listing.reference}</span>
                  </td>
                  <td>KES {listing.price.toLocaleString()}{listing.price_unit ? `/${listing.price_unit}` : ""}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`status_${listing.status}`] ?? ""}`}>
                      {listing.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>{listing.views_count}</td>
                  <td>{new Date(listing.created_at).toLocaleDateString()}</td>
                  <td className={styles.actionsCell}>
                    <Link href={`/listings/${listing.slug}`} className={styles.actionLink}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}