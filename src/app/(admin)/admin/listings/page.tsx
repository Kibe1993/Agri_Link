import Link from "next/link";
import { ListPlus } from "lucide-react";
import { getAdminListings } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { renderStatusLabel } from "@/lib/admin/render-status-label";
import styles from "./page.module.css";

export default async function AdminListingsPage() {
  const listings = await getAdminListings();

  return (
    <div className={styles.page}>
      <PageHeader title="Listings" />

      {listings.length === 0 ? (
        <EmptyState icon={ListPlus} title="No listings" message="No listings found." />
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
                    <Link href={`/admin/listings/${listing.id}`} className={styles.link}>{listing.title}</Link>
                  </td>
                  <td>{listing.category_name}</td>
                  <td>{listing.seller_name ?? "—"}</td>
                  <td>KES {listing.price.toLocaleString()}</td>
                  <td>
                    <span className={styles.badge}>{renderStatusLabel(listing.status)}</span>
                  </td>
                  <td>
                    <span className={styles.badge}>{renderStatusLabel(listing.moderation_status)}</span>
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