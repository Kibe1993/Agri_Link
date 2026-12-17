import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Flag, CreditCard, ScrollText, History, Lock } from "lucide-react";
import { getAdminListingDetail } from "@/services/admin.service";
import { AdminActionButton } from "@/components/admin/admin-action-button";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await getAdminListingDetail(id);
  if (!listing) notFound();

  const isPending = listing.moderation_status === "pending" || listing.moderation_status === "in_review";

  return (
    <div className={styles.page}>
      <Link href="/admin/listings" className={styles.backLink}>
        <ArrowLeft className={styles.backIcon} />
        Back to listings
      </Link>

      <PageHeader
        title={listing.title}
        description={`${listing.reference} • ${listing.category_name} • ${listing.seller_name ?? "Unknown seller"}`}
      />

      <div className={styles.layout}>
        <div className={styles.main}>
          {listing.primary_image_url && (
            <div className={styles.imageWrap}>
              <Image
                src={listing.primary_image_url}
                alt={listing.title}
                fill
                sizes="(min-width: 1024px) 700px, 100vw"
                className={styles.image}
              />
            </div>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Details</h2>
            <dl className={styles.details}>
              <div className={styles.detailRow}>
                <dt>Price</dt>
                <dd>KES {listing.price.toLocaleString()}</dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Status</dt>
                <dd>
                  <span className={`${styles.statusBadge} ${styles.statusDefault}`}>
                    {listing.status.replace(/_/g, " ")}
                  </span>
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Moderation</dt>
                <dd>
                  <span
                    className={`${styles.statusBadge} ${
                      listing.moderation_status === "approved"
                        ? styles.statusActive
                        : isPending
                          ? styles.statusPending
                          : listing.moderation_status === "rejected"
                            ? styles.statusRejected
                            : styles.statusDefault
                    }`}
                  >
                    {listing.moderation_status.replace(/_/g, " ")}
                  </span>
                </dd>
              </div>
              <div className={styles.detailRow}>
                <dt>Created</dt>
                <dd>{new Date(listing.created_at).toLocaleString()}</dd>
              </div>
              {listing.expires_at && (
                <div className={styles.detailRow}>
                  <dt>Expires</dt>
                  <dd>{new Date(listing.expires_at).toLocaleString()}</dd>
                </div>
              )}
              {listing.seller_id && (
                <div className={styles.detailRow}>
                  <dt>Seller</dt>
                  <dd>
                    <Link href={`/admin/users/${listing.seller_id}`} className={styles.backLink}>
                      {listing.seller_name ?? "View seller"}
                    </Link>
                  </dd>
                </div>
              )}
            </dl>
            {listing.description && (
              <p className={styles.description}>{listing.description}</p>
            )}
          </section>

          {listing.pricing_snapshot && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>
                <Lock className={styles.sectionIcon} />
                Pricing snapshot (immutable)
              </h2>
              <p className={styles.empty}>
                Captured at publication. Changes to token rates do not affect this snapshot.
              </p>
              <dl className={styles.details}>
                {Object.entries(listing.pricing_snapshot).map(([key, value]) => (
                  <div key={key} className={styles.detailRow}>
                    <dt>{key.replace(/_/g, " ")}</dt>
                    <dd>{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <Flag className={styles.sectionIcon} />
              Reports ({listing.reports.length})
            </h2>
            {listing.reports.length === 0 ? (
              <p className={styles.empty}>No reports filed.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Reason</th>
                      <th>Status</th>
                      <th>Description</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {listing.reports.map((report) => (
                      <tr key={report.id}>
                        <td>{report.reason.replace(/_/g, " ")}</td>
                        <td>{report.status}</td>
                        <td>{report.description.slice(0, 80)}</td>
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
              <CreditCard className={styles.sectionIcon} />
              Payments ({listing.payments.length})
            </h2>
            {listing.payments.length === 0 ? (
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
                    {listing.payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>KES {Number(payment.amount).toLocaleString()}</td>
                        <td>{payment.status}</td>
                        <td>{payment.payment_purpose}</td>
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
              <History className={styles.sectionIcon} />
              Status history ({listing.statusHistory.length})
            </h2>
            {listing.statusHistory.length === 0 ? (
              <p className={styles.empty}>No status changes recorded.</p>
            ) : (
              <div className={styles.historyList}>
                {listing.statusHistory.map((entry) => (
                  <div key={entry.id} className={styles.historyItem}>
                    <span className={styles.historyChange}>
                      {entry.from_status ?? "—"} → {entry.to_status.replace(/_/g, " ")}
                      {entry.reason && ` (${entry.reason})`}
                    </span>
                    <span className={styles.historyTime}>
                      {new Date(entry.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <ScrollText className={styles.sectionIcon} />
              Audit history ({listing.auditHistory.length})
            </h2>
            {listing.auditHistory.length === 0 ? (
              <p className={styles.empty}>No audit history.</p>
            ) : (
              <div className={styles.auditList}>
                {listing.auditHistory.map((entry) => (
                  <div key={entry.id} className={styles.auditItem}>
                    <span className={styles.auditAction}>{entry.action.replace(/_/g, " ")}</span>
                    <span className={styles.auditTime}>
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.actionCard}>
            <h3 className={styles.actionTitle}>Moderation actions</h3>
            <div className={styles.actionGroup}>
              <AdminActionButton
                label="Approve"
                apiPath={`/api/admin/moderation/${id}/decision`}
                method="POST"
                body={{ decision: "approve" }}
                variant="primary"
                confirmMessage="Approve this listing?"
                disabled={!isPending}
              />
              <AdminActionButton
                label="Request corrections"
                apiPath={`/api/admin/moderation/${id}/decision`}
                method="POST"
                body={{ decision: "corrections" }}
                variant="secondary"
                confirmMessage="Request corrections for this listing?"
                disabled={!isPending}
              />
              <AdminActionButton
                label="Reject"
                apiPath={`/api/admin/moderation/${id}/decision`}
                method="POST"
                body={{ decision: "reject" }}
                variant="danger"
                confirmMessage="Reject this listing?"
                disabled={!isPending}
              />
              <AdminActionButton
                label="Suspend"
                apiPath={`/api/admin/moderation/${id}/decision`}
                method="POST"
                body={{ decision: "suspend" }}
                variant="danger"
                confirmMessage="Suspend this listing?"
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}