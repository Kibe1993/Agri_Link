import Link from "next/link";
import { Users, ListPlus, Flag, CreditCard, AlertTriangle, TrendingUp, RotateCcw } from "lucide-react";
import { getAdminOverviewStats } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function AdminOverviewPage() {
  const stats = await getAdminOverviewStats();

  return (
    <div className={styles.page}>
      <PageHeader title="Overview" description="Monitor platform activity, moderation queue, and revenue." />

      <div className={styles.stats}>
        <Link href="/admin/users" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <Users className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{stats.totalUsers}</p>
              <p className={styles.statLabel}>Total users</p>
            </div>
          </div>
        </Link>
        <div className={styles.statCard}>
          <TrendingUp className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.newUsers30d}</p>
            <p className={styles.statLabel}>New users (30d)</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Users className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.activeSellers}</p>
            <p className={styles.statLabel}>Active sellers</p>
          </div>
        </div>
        <Link href="/admin/listings" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <ListPlus className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{stats.activeListings}</p>
              <p className={styles.statLabel}>Active listings</p>
            </div>
          </div>
        </Link>
        <Link href="/admin/moderation" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <Flag className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{stats.pendingModeration}</p>
              <p className={styles.statLabel}>Pending moderation</p>
            </div>
          </div>
        </Link>
        <Link href="/admin/payments" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <CreditCard className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>KES {stats.grossRevenue.toLocaleString()}</p>
              <p className={styles.statLabel}>Gross revenue</p>
            </div>
          </div>
        </Link>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>KES {stats.netRevenue.toLocaleString()}</p>
            <p className={styles.statLabel}>Net revenue</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <RotateCcw className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.reversals}</p>
            <p className={styles.statLabel}>Reversals</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{stats.paidListings}</p>
            <p className={styles.statLabel}>Paid listings</p>
          </div>
        </div>
        <Link href="/admin/payments" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <AlertTriangle className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{stats.failedPayments}</p>
              <p className={styles.statLabel}>Failed payments</p>
            </div>
          </div>
        </Link>
        <Link href="/admin/reports" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <Flag className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{stats.reportedListings}</p>
              <p className={styles.statLabel}>Reported listings</p>
            </div>
          </div>
        </Link>
      </div>

      <p className={styles.note}>
        Net revenue = gross revenue minus reversed and failed payments. It is not profit.
      </p>

      <p className={styles.note}>
        Payment reconciliation runs once daily. Pending payments may take up to 24 hours to reconcile if the Daraja callback was never received. Real-time callbacks are processed immediately.
      </p>
    </div>
  );
}