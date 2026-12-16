import { ClipboardCheck } from "lucide-react";
import { getAdminTickets } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminTicketsPage() {
  const tickets = await getAdminTickets();

  return (
    <div className={styles.page}>
      <PageHeader title="Support Tickets" description={`${tickets.length} ticket(s) submitted.`} />
      {tickets.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No tickets" message="No support tickets." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Status</th>
                <th>Description</th>
                <th>Filed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => {
                const isOpen = ticket.status === "open" || ticket.status === "in_progress";
                return (
                  <tr key={ticket.id}>
                    <td>{ticket.subject}</td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          ticket.status === "resolved"
                            ? styles.badgeResolved
                            : ticket.status === "closed"
                              ? styles.badgeClosed
                              : styles.badgeOpen
                        }`}
                      >
                        {ticket.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className={styles.description}>{ticket.description.slice(0, 100)}</td>
                    <td>{new Date(ticket.created_at).toLocaleDateString()}</td>
                    <td>
                      {isOpen ? (
                        <div className={styles.actions}>
                          <AdminActionButton
                            label="Resolve"
                            apiPath={`/api/admin/tickets/${ticket.id}`}
                            method="PATCH"
                            body={{ status: "resolved" }}
                            variant="primary"
                            confirmMessage="Mark this ticket as resolved?"
                          />
                          <AdminActionButton
                            label="Close"
                            apiPath={`/api/admin/tickets/${ticket.id}`}
                            method="PATCH"
                            body={{ status: "closed" }}
                            variant="secondary"
                            confirmMessage="Close this ticket?"
                          />
                        </div>
                      ) : (
                        <span className={styles.badge}>{ticket.status.replace(/_/g, " ")}</span>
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