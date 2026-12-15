import { ScrollText } from "lucide-react";
import { getAdminAuditLog } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export default async function AdminAuditPage() {
  const logs = await getAdminAuditLog();

  return (
    <div className={styles.page}>
      <PageHeader title="Audit logs" />
      <p className={styles.note}>
        Every sensitive administrative action is recorded. Logs cannot be modified from this interface.
      </p>

      {logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit entries" message="No audit entries yet." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Admin</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Entity ID</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td className={styles.timestamp}>{new Date(log.created_at).toLocaleString()}</td>
                  <td className={styles.admin}>{log.admin_clerk_user_id.slice(0, 12)}…</td>
                  <td className={styles.action}>{log.action}</td>
                  <td>{log.entity_type}</td>
                  <td className={styles.entityId}>{log.entity_id.slice(0, 8)}…</td>
                  <td className={styles.details}>{JSON.stringify(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}