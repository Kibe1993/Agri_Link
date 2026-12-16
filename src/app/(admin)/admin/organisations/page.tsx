import { Building2 } from "lucide-react";
import { getAdminOrganisations } from "@/services/admin.service";
import type { AdminOrganisation } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminOrganisationsPage() {
  const organisations = await getAdminOrganisations();

  return (
    <div className={styles.page}>
      <PageHeader
        title="Organisations"
        description={`${organisations.length} organisation(s) registered.`}
      />

      {organisations.length === 0 ? (
        <EmptyState icon={Building2} title="No organisations" message="No organisations found." />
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
                        <AdminActionButton
                          label="Suspend"
                          apiPath={`/api/admin/organisations/${org.id}/suspend`}
                          variant="danger"
                          confirmMessage="Suspend this organisation?"
                        />
                      ) : (
                        <AdminActionButton
                          label="Reactivate"
                          apiPath={`/api/admin/organisations/${org.id}/reactivate`}
                          variant="primary"
                          confirmMessage="Reactivate this organisation?"
                        />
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