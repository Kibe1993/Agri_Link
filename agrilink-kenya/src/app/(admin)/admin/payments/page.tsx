import { getAdminPayments } from "@/services/admin.service";
import styles from "./page.module.css";

const purposeLabels: Record<string, string> = {
  listing_fee: "Listing fee",
  credit_bundle: "Credit bundle",
  featured_upgrade: "Featured upgrade",
  business_subscription: "Business package",
  renewal: "Renewal",
};

export default async function AdminPaymentsPage() {
  const payments = await getAdminPayments();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Payments</h1>
      <p className={styles.note}>
        Administrators cannot manually manufacture successful M-Pesa confirmations. Any adjustment is recorded in the audit log.
      </p>

      {payments.length === 0 ? (
        <p className={styles.empty}>No payments found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Purpose</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Receipt</th>
                <th>Failure reason</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                  <td>{purposeLabels[payment.payment_purpose] ?? payment.payment_purpose}</td>
                  <td>KES {payment.amount.toLocaleString()}</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`status_${payment.status}`] ?? ""}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td className={styles.receipt}>{payment.provider_receipt_number ?? "—"}</td>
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