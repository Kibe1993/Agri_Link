import Link from "next/link";
import { getSession } from "@/services/auth.service";
import { getMyInstitution } from "@/services/institution-profile.service";
import { getMyInstitutionalOfferings } from "@/services/institutional-offering.service";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

export default async function InstitutionOfferingsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Offerings</h1>
        <p className={styles.subtitle}>Complete onboarding to manage offerings.</p>
      </div>
    );
  }

  const institution = await getMyInstitution(session.profile.id);
  if (!institution) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Offerings</h1>
        <p className={styles.subtitle}>You are not a member of any institution.</p>
        <Link href="/onboarding" className={styles.cta}>Register an institution</Link>
      </div>
    );
  }

  const { offerings } = await getMyInstitutionalOfferings(session).catch(() => ({
    organisation: null,
    offerings: [],
  }));

  return (
    <div className={styles.page}>
      <PageHeader title="Offerings" description="Manage your institutional offerings." />

      <div className={styles.actions}>
        <Link href="/dashboard/institution/offerings/new" className={styles.createBtn}>
          Create offering
        </Link>
      </div>

      {offerings.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No offerings yet</h2>
          <p className={styles.emptyText}>
            Create your first institutional offering to reach farmers and buyers.
          </p>
        </div>
      ) : (
        <div className={styles.table}>
          <div className={styles.tableHeader}>
            <span className={styles.colTitle}>Title</span>
            <span className={styles.colType}>Type</span>
            <span className={styles.colStatus}>Status</span>
            <span className={styles.colDate}>Created</span>
            <span className={styles.colActions}>Actions</span>
          </div>
          {offerings.map((offering) => (
            <div key={offering.id} className={styles.tableRow}>
              <span className={styles.colTitle}>{offering.title}</span>
              <span className={styles.colType}>{offering.offering_type.replace(/_/g, " ")}</span>
              <span className={`${styles.colStatus} ${styles[`status_${offering.status}`] ?? ""}`}>
                {offering.status.replace(/_/g, " ")}
              </span>
              <span className={styles.colDate}>
                {new Date(offering.created_at).toLocaleDateString()}
              </span>
              <span className={styles.colActions}>
                <Link href={`/institutions/${institution.id}`} className={styles.viewBtn}>
                  View
                </Link>
                {offering.status === "draft" && (
                  <span className={styles.draftHint}>Draft</span>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}