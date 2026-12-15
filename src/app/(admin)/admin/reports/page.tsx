import { BarChart3 } from "lucide-react";
import { getAdminReports } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "../page.module.css";

export default async function AdminReportsPage() {
  const reports = await getAdminReports();

  return (
    <div className={styles.page}>
      <PageHeader title="Reports" />
      {reports.length === 0 ? (
        <EmptyState icon={BarChart3} title="No reports" message="No reports submitted." />
      ) : (
        <div className={styles.stats}>
          {reports.map((report) => (
            <div key={report.id} className={styles.statCard}>
              <div>
                <p className={styles.statLabel}>{report.reason.replace(/_/g, " ")}</p>
                <p className={styles.statValue}>{report.status}</p>
                <p className={styles.note}>{report.description.slice(0, 100)}</p>
                <p className={styles.note}>Listing: {report.listing_id}</p>
                <p className={styles.note}>Filed: {new Date(report.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}