"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Pencil } from "lucide-react";
import styles from "./pricing-edit-field.module.css";

type PricingEditFieldProps = {
  pricingKey: string;
  value: number;
};

export function PricingEditField({ pricingKey, value }: PricingEditFieldProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEdit() {
    setDraft(String(value));
    setError(null);
    setEditing(true);
  }

  function cancelEdit() {
    setEditing(false);
    setError(null);
  }

  async function save() {
    const numValue = Number(draft);
    if (Number.isNaN(numValue) || numValue < 0) {
      setError("Value must be a non-negative number");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/pricing/${pricingKey}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: numValue }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  if (editing) {
    return (
      <div className={styles.editRow}>
        <input
          type="number"
          step="0.01"
          min="0"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={styles.input}
          disabled={loading}
          autoFocus
        />
        <button
          type="button"
          onClick={save}
          disabled={loading}
          className={`${styles.iconButton} ${styles.saveButton}`}
        >
          <Check className={styles.icon} />
        </button>
        <button
          type="button"
          onClick={cancelEdit}
          disabled={loading}
          className={`${styles.iconButton} ${styles.cancelButton}`}
        >
          <X className={styles.icon} />
        </button>
        {error && <p className={styles.error}>{error}</p>}
      </div>
    );
  }

  return (
    <div className={styles.displayRow}>
      <span className={styles.value}>{value}</span>
      <button
        type="button"
        onClick={startEdit}
        className={styles.editButton}
        title="Edit value"
      >
        <Pencil className={styles.icon} />
      </button>
    </div>
  );
}