import { Coins, TrendingUp, TrendingDown } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getCredits, getCreditTransactions } from "@/services/credit.service";
import { getCreditBundles } from "@/services/payment.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

const txnLabels: Record<string, string> = {
  purchase: "Purchase",
  consumption: "Consumption",
  refund: "Refund",
};

export default async function CreditsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Listing credits</h1>
        <p className={styles.subtitle}>Complete your profile to manage credits.</p>
      </div>
    );
  }

  const [credits, transactions, bundles] = await Promise.all([
    getCredits(session),
    getCreditTransactions(session),
    getCreditBundles(),
  ]);

  return (
    <div className={styles.page}>
      <PageHeader title="Listing credits" />
      <p className={styles.note}>
        Credits let you publish listings without paying per advertisement. Buy a bundle to top up.
      </p>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <Coins className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{credits.totalRemaining}</p>
            <p className={styles.statLabel}>Available credits</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <TrendingUp className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{credits.totalPurchased}</p>
            <p className={styles.statLabel}>Purchased</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <TrendingDown className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{credits.totalConsumed}</p>
            <p className={styles.statLabel}>Consumed</p>
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Credit bundles</h2>
        <div className={styles.bundles}>
          {bundles.map((bundle) => (
            <div key={bundle.id} className={styles.bundle}>
              <h3 className={styles.bundleLabel}>{bundle.label}</h3>
              <p className={styles.bundlePrice}>KES {bundle.price.toLocaleString()}</p>
              <p className={styles.bundleCredits}>{bundle.credits} listings</p>
            </div>
          ))}
        </div>
        <p className={styles.hint}>Bundle purchases are initiated from the listing payment flow.</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Credit transactions</h2>
        {transactions.length === 0 ? (
          <EmptyState icon={Coins} title="No credit transactions yet" />
        ) : (
          <ul className={styles.list}>
            {transactions.map((txn) => (
              <li key={txn.id} className={styles.listItem}>
                <span className={styles.txnType}>{txnLabels[txn.transaction_type] ?? txn.transaction_type}</span>
                <span className={txn.amount >= 0 ? styles.txnPositive : styles.txnNegative}>
                  {txn.amount >= 0 ? "+" : ""}{txn.amount}
                </span>
                <span className={styles.txnDate}>{new Date(txn.created_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}