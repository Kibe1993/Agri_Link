import Link from "next/link";
import { getSession } from "@/services/auth.service";
import { getSellerListings } from "@/services/listing.service";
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
      <div className={styles.header}>
        <h1 className={styles.title}>My listings</h1>
        <Link href="/dashboard/sell" className={styles.cta}>Create listing</Link>
      </div>

      {listings.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No listings yet</h2>
          <p className={styles.emptyText}>Create your first agricultural advertisement.</p>
        </div>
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