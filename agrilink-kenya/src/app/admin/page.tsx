import { Users, ListPlus, Flag, CreditCard, AlertTriangle } from "lucide-react";
import { getAdminOverviewStats } from "@/services/admin.service";
import styles from "./page.module.css";

export default async function AdminOverviewPage() {
  const stats = await getAdminOverviewStats();

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Overview</h1>

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <Users className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.totalUsers}</p>
            <p className={styles.statLabel}>Total users</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Users className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.activeSellers}</p>
            <p className={styles.statLabel}>Active sellers</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <ListPlus className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.activeListings}</p>
            <p className={styles.statLabel}>Active listings</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Flag className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.pendingModeration}</p>
            <p className={styles.statLabel}>Pending moderation</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>KES {stats.grossRevenue.toLocaleString()}</p>
            <p className={styles.statLabel}>Gross revenue</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.paidListings}</p>
            <p className={styles.statLabel}>Paid listings</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <AlertTriangle className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.failedPayments}</p>
            <p className={styles.statLabel}>Failed payments</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Flag className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.reportedListings}</p>
            <p className={styles.statLabel}>Reported listings</p>
          </div>
        </div>
      </div>

      <p className={styles.note}>
        Gross revenue is the total of successful payments before payment-provider costs. It is not profit.
      </p>
    </div>
  );
}