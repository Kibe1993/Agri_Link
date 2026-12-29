import type { CreditSummary, CreditTransaction } from "@/types/credit.types";
import { BuyCredits } from "./buy-credits";
import styles from "./profile-credits.module.css";

export function ProfileCredits({
  summary,
  transactions,
  username,
}: {
  summary: CreditSummary;
  transactions: CreditTransaction[];
  username: string;
}) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Credits</h1>
      <div className={styles.balance}>
        <span className={styles.balanceValue}>{summary.totalRemaining}</span>
        <span className={styles.balanceLabel}>available credits</span>
      </div>
      <BuyCredits username={username} />
      <h2 className={styles.sectionTitle}>Transaction history</h2>
      {transactions.length === 0 ? (
        <p className={styles.empty}>No credit transactions yet.</p>
      ) : (
        <ul className={styles.list}>
          {transactions.map((tx) => (
            <li key={tx.id} className={styles.row}>
              <span>{tx.transaction_type}</span>
              <span>{tx.amount > 0 ? "+" : ""}{tx.amount}</span>
              <span className={styles.date}>{new Date(tx.created_at).toLocaleDateString()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}