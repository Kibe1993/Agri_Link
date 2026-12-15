import { getAdminInstitutionalOfferings } from "@/services/admin.service";
import type { AdminInstitutionalOffering } from "@/services/admin.service";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminInstitutionalOfferingsPage() {
  const offerings = await getAdminInstitutionalOfferings();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Institutional offerings</h1>
        <p className={styles.subtitle}>{offerings.length} institutional offering(s) registered.</p>
      </header>

      {offerings.length === 0 ? (
        <p className={styles.empty}>No institutional offerings found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Organisation</th>
                <th>Type</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {offerings.map((offering: AdminInstitutionalOffering) => (
                <tr key={offering.id}>
                  <td>{offering.title}</td>
                  <td>{offering.category_name}</td>
                  <td>{offering.organisation_name ?? "—"}</td>
                  <td>{offering.offering_type.replace(/_/g, " ")}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`s_${offering.status}`] ?? styles.s_default}`}>
                      {offering.status}
                    </span>
                  </td>
                  <td>{new Date(offering.created_at).toLocaleDateString()}</td>
                  <td>
                    {offering.status === "active" && (
                      <form action={`/api/admin/institutional-offerings/${offering.id}/suspend`} method="post">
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