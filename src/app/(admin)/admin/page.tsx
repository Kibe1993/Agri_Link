import Link from "next/link";
import { Users, ListPlus, Flag, CreditCard, AlertTriangle, TrendingUp, RotateCcw, FileWarning, Activity } from "lucide-react";
import { getAdminOverviewStats, getAdminAuditLog } from "@/services/admin.service";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [stats, recentActivity] = await Promise.allSettled([
    getAdminOverviewStats(),
    getAdminAuditLog(10),
  ]);

  const s = stats.status === "fulfilled" ? stats.value : null;
  const activity = stats.status === "fulfilled" && recentActivity.status === "fulfilled" ? recentActivity.value : [];

  if (!s) {
    return (
      <div className={styles.page}>
        <PageHeader title="Overview" description="Monitor platform activity, moderation queue, and revenue." />
        <p className={styles.note}>Unable to load overview data. Please try again.</p>
      </div>
    );
  }

  const alerts = [
    { count: s.pendingModeration, label: "Pending moderation", href: "/admin/moderation", icon: Flag },
    { count: s.reportedListings, label: "Reported listings", href: "/admin/reports", icon: FileWarning },
    { count: s.failedPayments, label: "Failed payments", href: "/admin/payments", icon: AlertTriangle },
  ].filter((a) => a.count > 0);

  return (
    <div className={styles.page}>
      <PageHeader title="Overview" description="Monitor platform activity, moderation queue, and revenue." />

      <div className={styles.stats}>
        <Link href="/admin/users" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <Users className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{s.totalUsers}</p>
              <p className={styles.statLabel}>Total users</p>
            </div>
          </div>
        </Link>
        <div className={styles.statCard}>
          <TrendingUp className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{s.newUsers30d}</p>
            <p className={styles.statLabel}>New users (30d)</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <Users className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{s.activeSellers}</p>
            <p className={styles.statLabel}>Active sellers</p>
          </div>
        </div>
        <Link href="/admin/listings" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <ListPlus className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{s.activeListings}</p>
              <p className={styles.statLabel}>Active listings</p>
            </div>
          </div>
        </Link>
        <Link href="/admin/moderation" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <Flag className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{s.pendingModeration}</p>
              <p className={styles.statLabel}>Pending moderation</p>
            </div>
          </div>
        </Link>
        <Link href="/admin/payments" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <CreditCard className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>KES {s.grossRevenue.toLocaleString()}</p>
              <p className={styles.statLabel}>Gross revenue</p>
            </div>
          </div>
        </Link>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>KES {s.netRevenue.toLocaleString()}</p>
            <p className={styles.statLabel}>Net revenue</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <RotateCcw className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{s.reversals}</p>
            <p className={styles.statLabel}>Reversals</p>
          </div>
        </div>
        <div className={styles.statCard}>
          <CreditCard className={styles.statIcon} />
          <div>
            <p className={styles.statValue}>{s.paidListings}</p>
            <p className={styles.statLabel}>Paid listings</p>
          </div>
        </div>
        <Link href="/admin/payments" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <AlertTriangle className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{s.failedPayments}</p>
              <p className={styles.statLabel}>Failed payments</p>
            </div>
          </div>
        </Link>
        <Link href="/admin/reports" className={styles.statCardLink}>
          <div className={styles.statCard}>
            <FileWarning className={styles.statIcon} />
            <div>
              <p className={styles.statValue}>{s.reportedListings}</p>
              <p className={styles.statLabel}>Reported listings</p>
            </div>
          </div>
        </Link>
      </div>

      {alerts.length > 0 && (
        <section className={styles.alertsSection}>
          <h2 className={styles.sectionTitle}>Needs attention</h2>
          <div className={styles.alerts}>
            {alerts.map((alert) => {
              const Icon = alert.icon;
              return (
                <Link key={alert.href} href={alert.href} className={styles.alertCard}>
                  <Icon className={styles.alertIcon} />
                  <div>
                    <p className={styles.alertCount}>{alert.count}</p>
                    <p className={styles.alertLabel}>{alert.label}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {activity.length > 0 && (
        <section className={styles.activitySection}>
          <h2 className={styles.sectionTitle}>
            <Activity className={styles.sectionIcon} />
            Recent activity
          </h2>
          <div className={styles.activityList}>
            {activity.map((entry) => (
              <div key={entry.id} className={styles.activityItem}>
                <div className={styles.activityBadge}>
                  {entry.action}
                </div>
                <div className={styles.activityDetails}>
                  <p className={styles.activityAction}>
                    {entry.action.replace(/_/g, " ")} — {entry.entity_type.replace(/_/g, " ")}
                  </p>
                  <p className={styles.activityTime}>
                    {new Date(entry.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className={styles.note}>
        Net revenue = gross revenue minus reversed and failed payments. It is not profit.
      </p>

      <p className={styles.note}>
        Payment reconciliation runs once daily. Pending payments may take up to 24 hours to reconcile if the Daraja callback was never received. Real-time callbacks are processed immediately.
      </p>
    </div>
  );
}