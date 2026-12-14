"use client";

import { useState } from "react";
import { Flag, X } from "lucide-react";
import styles from "./report-listing-modal.module.css";

type ReportReason =
  | "inaccurate_description"
  | "prohibited_item"
  | "spam_or_fraud"
  | "inappropriate_content"
  | "price_manipulation"
  | "counterfeit_goods"
  | "other";

const REASON_LABELS: Record<ReportReason, string> = {
  inaccurate_description: "Inaccurate description",
  prohibited_item: "Prohibited item",
  spam_or_fraud: "Spam or fraud",
  inappropriate_content: "Inappropriate content",
  price_manipulation: "Price manipulation",
  counterfeit_goods: "Counterfeit goods",
  other: "Other",
};

export function ReportListingModal({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("inaccurate_description");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/listings/${listingId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason, description }),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? "Failed to submit report");
      }
      setSuccess(true);
      setOpen(false);
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return <p className={styles.success}>Report submitted. Thank you.</p>;
  }

  return (
    <>
      <button type="button" className={styles.trigger} onClick={() => setOpen(true)}>
        <Flag className={styles.icon} />
        Report listing
      </button>
      {open && (
        <div className={styles.overlay} onClick={() => setOpen(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.close} onClick={() => setOpen(false)}>
              <X />
            </button>
            <h2 className={styles.heading}>Report this listing</h2>
            <form onSubmit={handleSubmit} className={styles.form}>
              <label className={styles.label}>
                Reason
                <select
                  className={styles.select}
                  value={reason}
                  onChange={(e) => setReason(e.target.value as ReportReason)}
                >
                  {Object.entries(REASON_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className={styles.label}>
                Description
                <textarea
                  className={styles.textarea}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  minLength={10}
                  maxLength={2000}
                  required
                  placeholder="Please describe the issue..."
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