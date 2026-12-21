"use client";

import { useState } from "react";
import { Flag, X } from "lucide-react";
import type { CommentReportReason } from "@/types/interaction.types";
import styles from "./report-comment-modal.module.css";

const REASON_LABELS: Record<CommentReportReason, string> = {
  unrelated_advertisement: "Unrelated advertisement",
  spam: "Spam",
  fraudulent_promotion: "Fraudulent promotion",
  harassment: "Harassment",
  abuse: "Abuse",
  misleading_information: "Misleading information",
  inappropriate_content: "Inappropriate content",
  other: "Other",
};

type ReportCommentModalProps = {
  commentId: string;
  onSubmit: (reason: CommentReportReason, description?: string) => Promise<void>;
};

export function ReportCommentModal({ commentId, onSubmit }: ReportCommentModalProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<CommentReportReason>("unrelated_advertisement");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(reason, description.trim() || undefined);
      setSuccess(true);
      setOpen(false);
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return <p className={styles.success}>Report submitted. Thank you.</p>;
  }

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen(true)}
        aria-label="Report comment"
      >
        <Flag size={12} />
        Report
      </button>
      {open && (
        <div className={styles.overlay} onClick={() => setOpen(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.close}
              onClick={() => setOpen(false)}
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <h2 className={styles.heading}>Report this comment</h2>
            <form onSubmit={handleSubmit} className={styles.form}>
              <label className={styles.label}>
                Reason
                <select
                  className={styles.select}
                  value={reason}
                  onChange={(e) => setReason(e.target.value as CommentReportReason)}
                >
                  {Object.entries(REASON_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className={styles.label}>
                Description (optional)
                <textarea
                  className={styles.textarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={1000}
                  placeholder="Provide additional context..."
                />
              </label>
              {error && <p className={styles.error}>{error}</p>}
              <button type="submit" className={styles.submit} disabled={submitting}>
                {submitting ? "Submitting..." : "Submit report"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}