
import { VerificationSubmitButton } from "@/components/verification/verification-submit-button";
import styles from "./profile-verification.module.css";

type VerificationSubmission = {
  id: string;
  verification_type: "business" | "professional" | "institution";
  status: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  corrections_note: string | null;
  evidence_documents: string[];
  created_at: string;
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  corrections_required: "Corrections required",
  resubmitted: "Resubmitted",
  expired: "Expired",
};

const TYPE_LABELS: Record<string, string> = {
  business: "Business",
  professional: "Professional",
  institution: "Institution",
};

export function ProfileVerification({ submissions }: { submissions: VerificationSubmission[] }) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Verification</h1>
      <p className={styles.intro}>
        Submit documents to verify your business, professional credentials, or institution.
        Verification is reviewed by our team and is not granted automatically.
      </p>
      {submissions.length === 0 ? (
        <div className={styles.empty}>
          <p>No verification submissions yet.</p>
          <VerificationSubmitButton verificationType="business" />
        </div>
      ) : (
        <ul className={styles.list}>
          {submissions.map((sub) => (
            <li key={sub.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.type}>{TYPE_LABELS[sub.verification_type] ?? sub.verification_type}</span>
                <span className={`${styles.status} ${styles[`status_${sub.status}`] ?? ""}`}>
                  {STATUS_LABELS[sub.status] ?? sub.status}
                </span>
              </div>
              {sub.submitted_at && (
                <p className={styles.meta}>Submitted: {new Date(sub.submitted_at).toLocaleDateString()}</p>
              )}
              {sub.reviewed_at && (
                <p className={styles.meta}>Reviewed: {new Date(sub.reviewed_at).toLocaleDateString()}</p>
              )}
              {sub.rejection_reason && (
                <div className={styles.rejection}>
                  <strong>Reason:</strong> {sub.rejection_reason}
                </div>
              )}
              {sub.corrections_note && (
                <div className={styles.corrections}>
                  <strong>Corrections needed:</strong> {sub.corrections_note}
                </div>
              )}
              {sub.evidence_documents.length > 0 && (
                <p className={styles.docs}>{sub.evidence_documents.length} document(s) attached</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}