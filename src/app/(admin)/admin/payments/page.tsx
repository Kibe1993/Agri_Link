import { CreditCard } from "lucide-react";
import { getAdminPayments } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

const purposeLabels: Record<string, string> = {
  listing_fee: "Listing fee",
  credit_bundle: "Credit bundle",
  featured_upgrade: "Featured upgrade",
  business_subscription: "Business package",
  renewal: "Renewal",
};

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const payments = await getAdminPayments(100);

  const statusCounts = payments.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {});

  const totalRevenue = payments
    .filter((p) => p.status === "successful")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className={styles.page}>
      <PageHeader title="Payments" description={`${payments.length} payment(s) recorded.`} />
      <p className={styles.note}>
        Administrators cannot manually manufacture successful M-Pesa confirmations. Any adjustment is recorded in the audit log.
      </p>

      <div className={styles.summary}>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Successful</p>
          <p className={styles.summaryValue}>{statusCounts.successful ?? 0}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Pending</p>
          <p className={styles.summaryValue}>{(statusCounts.pending ?? 0) + (statusCounts.initiated ?? 0)}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Failed</p>
          <p className={styles.summaryValue}>{statusCounts.failed ?? 0}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Reversed</p>
          <p className={styles.summaryValue}>{statusCounts.reversed ?? 0}</p>
        </div>
        <div className={styles.summaryCard}>
          <p className={styles.summaryLabel}>Revenue (successful)</p>
          <p className={styles.summaryValue}>KES {totalRevenue.toLocaleString()}</p>
        </div>
      </div>

      {payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments" message="No payments found." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Purpose</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Fulfilment</th>
                <th>Phone</th>
                <th>Provider</th>
                <th>Receipt</th>
                <th>Checkout ID</th>
                <th>Confirmed</th>
                <th>Failure reason</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                  <td>{purposeLabels[payment.payment_purpose] ?? payment.payment_purpose}</td>
                  <td>KES {Number(payment.amount).toLocaleString()}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`status_${payment.status}`] ?? ""}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`fulfilment_${payment.fulfilment_status}`] ?? ""}`}>
                      {payment.fulfilment_status}
                    </span>
                  </td>
                  <td className={styles.receipt}>{payment.phone ?? "—"}</td>
                  <td>{payment.payment_provider}</td>
                  <td className={styles.receipt}>{payment.provider_receipt_number ?? "—"}</td>
                  <td className={styles.receipt}>{payment.provider_checkout_id?.slice(0, 12) ?? "—"}{payment.provider_checkout_id && "…"}</td>
                  <td>{payment.confirmed_at ? new Date(payment.confirmed_at).toLocaleString() : "—"}</td>
                  <td className={styles.failure}>{payment.failure_reason ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}