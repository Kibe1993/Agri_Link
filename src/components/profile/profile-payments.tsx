import styles from "./profile-payments.module.css";

type Payment = { id: string; amount: number; currency: string; status: string; payment_purpose: string; created_at: string };

export function ProfilePayments({ payments }: { payments: Payment[] }) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Payments</h1>
      {payments.length === 0 ? (
        <p className={styles.empty}>No payments yet.</p>
      ) : (
        <ul className={styles.list}>
          {payments.map((p) => (
            <li key={p.id} className={styles.row}>
              <span className={styles.purpose}>{p.payment_purpose}</span>
              <span className={styles.amount}>{p.currency} {p.amount}</span>
              <span className={`${styles.status} ${styles[`status_${p.status}`] ?? ""}`}>{p.status}</span>
              <span className={styles.date}>{new Date(p.created_at).toLocaleDateString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}