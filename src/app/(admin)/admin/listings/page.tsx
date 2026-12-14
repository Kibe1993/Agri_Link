import Link from "next/link";
import { getAdminListings } from "@/services/admin.service";
import styles from "./page.module.css";

export default async function AdminListingsPage() {
  const listings = await getAdminListings();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Listings</h1>

      {listings.length === 0 ? (
        <p className={styles.empty}>No listings found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Category</th>
                <th>Seller</th>
                <th>Price</th>
                <th>Status</th>
                <th>Moderation</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((listing) => (
                <tr key={listing.id}>
                  <td className={styles.reference}>{listing.reference}</td>
                  <td>
                    <Link href={`/listings/${listing.id}`} className={styles.link}>{listing.title}</Link>
                  </td>
                  <td>{listing.category_name}</td>
                  <td>{listing.seller_name ?? "—"}</td>
                  <td>KES {listing.price.toLocaleString()}</td>
                  <td>
                    <span className={styles.badge}>{listing.status.replace(/_/g, " ")}</span>
                  </td>
                  <td>
                    <span className={styles.badge}>{listing.moderation_status.replace(/_/g, " ")}</span>
                  </td>
                  <td>{new Date(listing.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}