import { getAdminReports } from "@/services/admin.service";
import styles from "../page.module.css";

export default async function AdminReportsPage() {
  const reports = await getAdminReports();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Reports</h1>
      {reports.length === 0 ? (
        <p className={styles.note}>No reports submitted.</p>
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