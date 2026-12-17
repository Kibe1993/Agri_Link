import { getRecentAuditLogs } from "@/services/audit.service";
import styles from "./audit-log-panel.module.css";

type AuditLogPanelProps = {
  entityTypes: string[];
  limit?: number;
};

export async function AuditLogPanel({ entityTypes, limit = 20 }: AuditLogPanelProps) {
  const logs = await getRecentAuditLogs(entityTypes, limit).catch(() => []);

  return (
    <section className={styles.panel}>
      <h2 className={styles.title}>Recent changes (audit log)</h2>
      {logs.length === 0 ? (
        <p className={styles.empty}>No recent changes recorded.</p>
      ) : (
        <div className={styles.list}>
          {logs.map((log) => (
            <div key={log.id} className={styles.entry}>
              <div className={styles.entryHeader}>
                <span className={styles.action}>{log.action.replace(/_/g, " ")}</span>
                <span className={styles.entityType}>{log.entity_type.replace(/_/g, " ")}</span>
                <span className={styles.time}>{new Date(log.created_at).toLocaleString()}</span>
              </div>
              {log.details && Object.keys(log.details).length > 0 && (
                <pre className={styles.details}>{JSON.stringify(log.details, null, 2)}</pre>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}