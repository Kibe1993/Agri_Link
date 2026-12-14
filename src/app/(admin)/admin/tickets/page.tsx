import { getAdminTickets } from "@/services/admin.service";
import styles from "../page.module.css";

export default async function AdminTicketsPage() {
  const tickets = await getAdminTickets();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Support Tickets</h1>
      {tickets.length === 0 ? (
        <p className={styles.note}>No support tickets.</p>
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