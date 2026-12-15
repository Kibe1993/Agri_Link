import { getAdminServiceOfferings } from "@/services/admin.service";
import type { AdminServiceOffering } from "@/services/admin.service";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminServiceOfferingsPage() {
  const offerings = await getAdminServiceOfferings();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Service offerings</h1>
        <p className={styles.subtitle}>{offerings.length} service offering(s) registered.</p>
      </header>

      {offerings.length === 0 ? (
        <p className={styles.empty}>No service offerings found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Provider</th>
                <th>Price</th>
                <th>Pricing model</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {offerings.map((offering: AdminServiceOffering) => (
                <tr key={offering.id}>
                  <td>{offering.title}</td>
                  <td>{offering.category_name}</td>
                  <td>{offering.provider_name ?? "—"}</td>
                  <td>{offering.price > 0 ? `KES ${offering.price.toLocaleString()}` : "—"}</td>
                  <td>{offering.pricing_model.replace(/_/g, " ")}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`s_${offering.status}`] ?? styles.s_default}`}>
                      {offering.status}
                    </span>
                  </td>
                  <td>{new Date(offering.created_at).toLocaleDateString()}</td>
                  <td>
                    {offering.status === "active" && (
                      <form action={`/api/admin/services/${offering.id}/suspend`} method="post">
                        <button type="submit" className={styles.suspendButton}>Suspend</button>
                      </form>
                    )}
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