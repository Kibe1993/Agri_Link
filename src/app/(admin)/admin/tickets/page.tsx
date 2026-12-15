import { ClipboardCheck } from "lucide-react";
import { getAdminTickets } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "../page.module.css";

export default async function AdminTicketsPage() {
  const tickets = await getAdminTickets();

  return (
    <div className={styles.page}>
      <PageHeader title="Support Tickets" />
      {tickets.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No tickets" message="No support tickets." />
      ) : (
        <div className={styles.stats}>
          {tickets.map((ticket) => (
            <div key={ticket.id} className={styles.statCard}>
              <div>
                <p className={styles.statLabel}>{ticket.subject}</p>
                <p className={styles.statValue}>{ticket.status}</p>
                <p className={styles.note}>{ticket.description.slice(0, 100)}</p>
                <p className={styles.note}>Filed: {new Date(ticket.created_at).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}