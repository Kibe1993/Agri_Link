import { BadgeCheck } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getMyInstitution } from "@/services/institution-profile.service";
import { getMySubmissions } from "@/services/verification.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export default async function InstitutionVerificationPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Verification</h1>
        <p className={styles.subtitle}>Complete onboarding to submit for verification.</p>
      </div>
    );
  }

  const institution = await getMyInstitution(session.profile.id);
  const submissions = await getMySubmissions(session).catch(() => []);

  return (
    <div className={styles.page}>
      <PageHeader title="Verification" description="Submit your institution for verification." />

      <div className={styles.infoBox}>
        <h2 className={styles.infoTitle}>Why get verified?</h2>
        <p className={styles.infoText}>
          A verified badge confirms your institution&apos;s identity and registration.
          Verification is required before you can publish offerings. The platform does NOT
          endorse or guarantee any financial product — verification only confirms that
          your submitted documents have been reviewed.
        </p>
      </div>

      {institution && institution.verification_status !== "verified" && (
        <div className={styles.actions}>
          <Button as="link" href="/api/verification/create" variant="primary">New verification submission</Button>
        </div>
      )}

      {institution && (
        <div className={styles.statusBox}>
          <span className={styles.statusLabel}>Current status:</span>
          <span className={styles.statusValue}>
            {institution.verification_status.replace(/_/g, " ")}
          </span>
        </div>
      )}

      {submissions.length === 0 ? (
        <EmptyState icon={BadgeCheck} title="No submissions yet" message="Submit your institution documents for review." />
      ) : (
        <ul className={styles.list}>
          {submissions.map((submission) => (
            <li key={submission.id} className={styles.listItem}>
              <div className={styles.submissionHeader}>
                <span className={styles.submissionType}>
                  {submission.verification_type.replace(/_/g, " ")}
                </span>
                <span className={`${styles.statusBadge} ${styles[`status_${submission.status}`] ?? ""}`}>
                  {submission.status.replace(/_/g, " ")}
                </span>
              </div>
              <span className={styles.submissionDate}>
                Submitted: {submission.submitted_at
                  ? new Date(submission.submitted_at).toLocaleDateString()
                  : "Not yet submitted"}
              </span>
              {submission.corrections_note && (
                <div className={styles.correctionsNote}>
                  <span className={styles.correctionsLabel}>Corrections required:</span>
                  <p className={styles.correctionsText}>{submission.corrections_note}</p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}