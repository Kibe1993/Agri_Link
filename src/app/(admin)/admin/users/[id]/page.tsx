import Link from "next/link";
import { notFound } from "next/navigation";
import { clerkClient } from "@clerk/nextjs/server";
import { ArrowLeft, ListPlus, Flag, CreditCard, ScrollText, Shield } from "lucide-react";
import { getAdminUserDetail } from "@/services/admin.service";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import { RoleSelector } from "@/components/admin/role-selector";
import { PageHeader } from "@/components/ui/page-header";
import { renderStatusLabel } from "@/lib/admin/render-status-label";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getAdminUserDetail(id);
  if (!user) notFound();

  let currentRole: string | null = null;
  try {
    const clerk = await clerkClient();
    const clerkUser = await clerk.users.getUser(user.clerk_user_id);
    currentRole = (clerkUser.publicMetadata?.role as string | undefined) ?? null;
  } catch {
    // Clerk user may not exist or API may fail; role selector shows "none"
  }

  return (
    <div className={styles.page}>
      <Link href="/admin/users" className={styles.backLink}>
        <ArrowLeft className={styles.backIcon} />
        Back to users
      </Link>

      <PageHeader title={user.full_name ?? "Unknown user"} description={`${user.account_type} • ${user.email ?? "No email"}`} />

      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Profile</h2>
            <dl className={styles.details}>
              <div className={styles.detailRow}>
                <dt>Name</dt>
                <dd>{user.full_name ?? "—"}</dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Email</dt>
                <dd>{user.email ?? "—"}</dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Phone</dt>
                <dd>{user.phone_number ?? "—"}</dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Account type</dt>
                <dd>{user.account_type}</dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Status</dt>
                <dd>
                  <span className={`${styles.statusBadge} ${user.is_active ? styles.statusActive : styles.statusInactive}`}>
                    {user.is_active ? "Active" : "Suspended"}
                  </span>
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Joined</dt>
                <dd>{new Date(user.created_at).toLocaleString()}</dd>
              </div>
            </dl>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <ListPlus className={styles.sectionIcon} />
              Listings ({user.listings.length})
            </h2>
            {user.listings.length === 0 ? (
              <p className={styles.empty}>No listings.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Moderation</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.listings.map((listing) => (
                      <tr key={listing.id}>
                        <td>{listing.title}</td>
                        <td>KES {Number(listing.price).toLocaleString()}</td>
                        <td>{renderStatusLabel(listing.status)}</td>
                        <td>{renderStatusLabel(listing.moderation_status)}</td>
                        <td>{new Date(listing.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <CreditCard className={styles.sectionIcon} />
              Payments ({user.payments.length})
            </h2>
            {user.payments.length === 0 ? (
              <p className={styles.empty}>No payments.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Purpose</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>KES {Number(payment.amount).toLocaleString()}</td>
                        <td>{payment.status}</td>
                        <td>{payment.purpose}</td>
                        <td>{new Date(payment.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <Flag className={styles.sectionIcon} />
              Reports ({user.reports.length})
            </h2>
            {user.reports.length === 0 ? (
              <p className={styles.empty}>No reports filed.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.reports.map((report) => (
                      <tr key={report.id}>
                        <td>{report.reason}</td>
                        <td>{report.status}</td>
                        <td>{new Date(report.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <ScrollText className={styles.sectionIcon} />
              Audit history ({user.auditHistory.length})
            </h2>
            {user.auditHistory.length === 0 ? (
              <p className={styles.empty}>No audit history.</p>
            ) : (
              <div className={styles.auditList}>
                {user.auditHistory.map((entry) => (
                  <div key={entry.id} className={styles.auditItem}>
                    <span className={styles.auditAction}>{entry.action.replace(/_/g, " ")}</span>
                    <span className={styles.auditTime}>{new Date(entry.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.actionCard}>
            <h3 className={styles.actionTitle}>Account actions</h3>
            {user.is_active ? (
              <AdminActionButton
                label="Suspend user"
                apiPath={`/api/admin/users/${id}/suspend`}
                variant="danger"
                confirmMessage="Suspend this user? They will be unable to access the platform."
              />
            ) : (
              <AdminActionButton
                label="Reactivate user"
                apiPath={`/api/admin/users/${id}/reactivate`}
                variant="primary"
                confirmMessage="Reactivate this user?"
              />
            )}
          </div>

          <div className={styles.actionCard}>
            <h3 className={styles.actionTitle}>
              <Shield className={styles.sectionIcon} />
              Admin role
            </h3>
            <RoleSelector clerkUserId={user.clerk_user_id} currentRole={currentRole} />
          </div>
        </aside>
      </div>
    </div>
  );
}