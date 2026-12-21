"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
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
};

export function ReportCommentModal({ commentId }: ReportCommentModalProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<CommentReportReason>("unrelated_advertisement");
  const [description, setDescription] = useState("");
  const [success, setSuccess] = useState(false);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/comments/${commentId}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, description: description.trim() || undefined }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        const error = new Error(data.error ?? `Failed: ${res.status}`);
        (error as Error & { statusCode: number }).statusCode = res.status;
        throw error;
      }
    },
    onSuccess: () => {
      setSuccess(true);
      setOpen(false);
      setDescription("");
      queryClient.invalidateQueries({ queryKey: ["comments"] });
    },
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate();
  }

  if (success) {
    return <p className={styles.success}>Report submitted. Thank you.</p>;
  }

  const errorMessage = mutation.error?.message;
  const isDuplicate = errorMessage?.includes("already reported");
  const isSelfReport = errorMessage?.includes("own comment");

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
              {mutation.error && (
                <p className={styles.error}>
                  {isDuplicate ? "You have already reported this comment." : isSelfReport ? "You cannot report your own comment." : errorMessage}
                </p>
              )}
              <button type="submit" className={styles.submit} disabled={mutation.isPending}>
                {mutation.isPending ? "Submitting..." : "Submit report"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}