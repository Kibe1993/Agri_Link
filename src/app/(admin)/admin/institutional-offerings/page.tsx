import { Landmark } from "lucide-react";
import { getAdminInstitutionalOfferings } from "@/services/admin.service";
import type { AdminInstitutionalOffering } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminInstitutionalOfferingsPage() {
  const offerings = await getAdminInstitutionalOfferings();

  return (
    <div className={styles.page}>
      <PageHeader
        title="Institutional offerings"
        description={`${offerings.length} institutional offering(s) registered.`}
      />

      {offerings.length === 0 ? (
        <EmptyState icon={Landmark} title="No institutional offerings" message="No institutional offerings found." />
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
                        <Button type="submit" variant="danger">Suspend</Button>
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