import { redirect } from "next/navigation";
import { getSession } from "@/services/auth.service";
import { getPendingSubmissions, getVerificationStats, getEvidenceRequirements } from "@/services/admin-verification.service";
import type { VerificationSubmission } from "@/services/verification.service";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminVerificationPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const { submissions } = await getPendingSubmissions(session, { page: 1, pageSize: 50 });
  const stats = await getVerificationStats(session);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Verification review queue</h1>
        <p className={styles.subtitle}>{stats.pending} pending submission(s) awaiting review.</p>
      </header>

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
        <div className={styles.empty}>
          <p>No pending verification submissions.</p>
        </div>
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
                    <button type="submit" className={styles.approveButton}>Approve</button>
                  </form>
                  <form action={`/api/admin/verification/${submission.id}/review`} method="post">
                    <input type="hidden" name="decision" value="rejected" />
                    <button type="submit" className={styles.rejectButton}>Reject</button>
                  </form>
                  <form action={`/api/admin/verification/${submission.id}/review`} method="post">
                    <input type="hidden" name="decision" value="corrections_requested" />
                    <button type="submit" className={styles.correctionsButton}>Corrections</button>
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