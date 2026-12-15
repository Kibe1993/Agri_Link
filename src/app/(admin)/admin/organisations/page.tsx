import { getAdminOrganisations } from "@/services/admin.service";
import type { AdminOrganisation } from "@/services/admin.service";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminOrganisationsPage() {
  const organisations = await getAdminOrganisations();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Organisations</h1>
        <p className={styles.subtitle}>{organisations.length} organisation(s) registered.</p>
      </header>

      {organisations.length === 0 ? (
        <p className={styles.empty}>No organisations found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Type</th>
                <th>Verification</th>
                <th>Status</th>
                <th>Members</th>
                <th>Owner</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {organisations.map((org: AdminOrganisation) => (
                <tr key={org.id}>
                  <td>{org.name}</td>
                  <td>{org.organisation_type.replace(/_/g, " ")}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`v_${org.verification_status}`] ?? styles.v_default}`}>
                      {org.verification_status}
                    </span>
                  </td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`s_${org.status}`] ?? styles.s_default}`}>
                      {org.status}
                    </span>
                  </td>
                  <td>{org.member_count}</td>
                  <td>{org.owner_name ?? "—"}</td>
                  <td>{new Date(org.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className={styles.actions}>
                      {org.status === "active" ? (
                        <form action={`/api/admin/organisations/${org.id}/suspend`} method="post">
                          <button type="submit" className={styles.suspendButton}>Suspend</button>
                        </form>
                      ) : (
                        <form action={`/api/admin/organisations/${org.id}/reactivate`} method="post">
                          <button type="submit" className={styles.activateButton}>Reactivate</button>
                        </form>
                      )}
                    </div>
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