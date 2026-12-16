import { BarChart3 } from "lucide-react";
import { getAdminReports } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const reports = await getAdminReports();

  return (
    <div className={styles.page}>
      <PageHeader title="Reports" description={`${reports.length} report(s) filed.`} />
      {reports.length === 0 ? (
        <EmptyState icon={BarChart3} title="No reports" message="No reports submitted." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Reason</th>
                <th>Status</th>
                <th>Description</th>
                <th>Listing</th>
                <th>Filed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => {
                const isOpen = report.status === "open" || report.status === "assigned";
                return (
                  <tr key={report.id}>
                    <td>{report.reason.replace(/_/g, " ")}</td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          report.status === "resolved"
                            ? styles.badgeResolved
                            : report.status === "dismissed"
                              ? styles.badgeDismissed
                              : styles.badgeOpen
                        }`}
                      >
                        {report.status}
                      </span>
                    </td>
                    <td className={styles.description}>{report.description.slice(0, 100)}</td>
                    <td>{report.listing_id.slice(0, 8)}…</td>
                    <td>{new Date(report.created_at).toLocaleDateString()}</td>
                    <td>
                      {isOpen ? (
                        <div className={styles.actions}>
                          <AdminActionButton
                            label="Resolve"
                            apiPath={`/api/admin/reports/${report.id}`}
                            method="PATCH"
                            body={{ status: "resolved" }}
                            variant="primary"
                            confirmMessage="Mark this report as resolved?"
                          />
                          <AdminActionButton
                            label="Dismiss"
                            apiPath={`/api/admin/reports/${report.id}`}
                            method="PATCH"
                            body={{ status: "dismissed" }}
                            variant="secondary"
                            confirmMessage="Dismiss this report?"
                          />
                        </div>
                      ) : (
                        <span className={styles.badge}>{report.status}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}