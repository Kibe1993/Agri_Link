import { redirect } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getPendingSubmissions, getVerificationStats, getEvidenceRequirements } from "@/services/admin-verification.service";
import type { VerificationSubmission } from "@/services/verification.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminVerificationPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const { submissions } = await getPendingSubmissions(session, { page: 1, pageSize: 50 });
  const stats = await getVerificationStats(session);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Verification review queue"
        description={`${stats.pending} pending submission(s) awaiting review.`}
      />

      <div className={styles.stats}>
        <div className={styles.statCard}>
          <p className={styles.statValue}>{stats.pending}</p>
          <p className={styles.statLabel}>Pending</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statValue}>{stats.approved}</p>
          <p className={styles.statLabel}>Approved</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statValue}>{stats.rejected}</p>
          <p className={styles.statLabel}>Rejected</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statValue}>{stats.correctionsRequired}</p>
          <p className={styles.statLabel}>Corrections required</p>
        </div>
      </div>

      {submissions.length === 0 ? (
        <EmptyState icon={BadgeCheck} title="No submissions" message="No pending verification submissions." />
      ) : (
        <div className={styles.queue}>
          {submissions.map((submission: VerificationSubmission) => {
            const requirements = getEvidenceRequirements(submission.verification_type);
            return (
              <div key={submission.id} className={styles.queueItem}>
                <div className={styles.itemContent}>
                  <h2 className={styles.itemTitle}>
                    {submission.verification_type} verification
                  </h2>
                  <p className={styles.itemMeta}>
                    Status: {submission.status} · Submitted: {submission.submitted_at ? new Date(submission.submitted_at).toLocaleDateString() : "—"}
                  </p>
                  {submission.organisation_id && (
                    <p className={styles.itemMeta}>Organisation ID: {submission.organisation_id}</p>
                  )}
                  {requirements.length > 0 && (
                    <div className={styles.requirements}>
                      <p className={styles.requirementsTitle}>Required evidence:</p>
                      <ul className={styles.requirementList}>
                        {requirements.map((req) => (
                          <li key={req.field} className={styles.requirementItem}>
                            {req.label} ({req.type})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {submission.evidence_documents.length > 0 && (
                    <p className={styles.itemMeta}>
                      Documents: {submission.evidence_documents.length} file(s)
                    </p>
                  )}
                </div>
                <div className={styles.itemActions}>
                  <form action={`/api/admin/verification/${submission.id}/review`} method="post">
                    <input type="hidden" name="decision" value="approved" />
                    <Button type="submit" variant="primary">Approve</Button>
                  </form>
                  <form action={`/api/admin/verification/${submission.id}/review`} method="post">
                    <input type="hidden" name="decision" value="rejected" />
                    <Button type="submit" variant="danger">Reject</Button>
                  </form>
                  <form action={`/api/admin/verification/${submission.id}/review`} method="post">
                    <input type="hidden" name="decision" value="corrections_requested" />
                    <Button type="submit" variant="secondary">Corrections</Button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}