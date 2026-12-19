"use client";

import { useState, useEffect, useRef } from "react";
import { X, AlertTriangle } from "lucide-react";
import { apiClient } from "@/lib/axios-client";
import { hasListingPayment } from "@/services/listing-payment-helpers.service";
import styles from "./delete-listing-confirmation.module.css";

type DeleteListingConfirmationProps = {
  listingId: string;
  listingTitle: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
};

export function DeleteListingConfirmation({
  listingId,
  listingTitle,
  onConfirm,
  onCancel,
}: DeleteListingConfirmationProps) {
  const [hasPayment, setHasPayment] = useState<boolean | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    hasListingPayment(listingId)
      .then((result) => {
        if (active) setHasPayment(result);
      })
      .catch(() => {
        if (active) setHasPayment(false);
      });
    confirmBtnRef.current?.focus();
    return () => {
      active = false;
    };
  }, [listingId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  const handleConfirm = async () => {
    setDeleting(true);
    setError(null);
    try {
      await apiClient.delete(`/api/listings/${listingId}`);
      await onConfirm();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to delete listing";
      setError(message);
      setDeleting(false);
    }
  };

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="delete-title">
      <div className={styles.modal}>
        <button className={styles.closeBtn} onClick={onCancel} aria-label="Close">
          <X size={18} />
        </button>
        <h2 id="delete-title" className={styles.title}>
          Delete listing?
        </h2>
        <p className={styles.message}>
          You are about to delete <strong>{listingTitle}</strong>. This action cannot be undone.
        </p>
        {hasPayment === true && (
          <div className={styles.paymentWarning}>
            <AlertTriangle size={16} className={styles.warningIcon} />
            <span>
              This listing has an existing payment. The payment record will be preserved for audit purposes.
            </span>
          </div>
        )}
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.actions}>
          <button className={styles.cancelBtn} onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button
            ref={confirmBtnRef}
            className={styles.deleteBtn}
            onClick={handleConfirm}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}