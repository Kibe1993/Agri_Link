import { CreditCard } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSellerPayments } from "@/services/payment.service";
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

export default async function PaymentsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Payments</h1>
        <p className={styles.subtitle}>Complete your profile to view payment history.</p>
      </div>
    );
  }

  const payments = await getSellerPayments(session);

  return (
    <div className={styles.page}>
      <PageHeader title="Payments" />

      {payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments yet" message="Your payment history will appear here." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Purpose</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                  <td>{purposeLabels[payment.payment_purpose] ?? payment.payment_purpose}</td>
                  <td>KES {payment.amount.toLocaleString()}</td>
                  <td>M-Pesa</td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles[`status_${payment.status}`] ?? ""}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td className={styles.receipt}>{payment.provider_receipt_number ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}