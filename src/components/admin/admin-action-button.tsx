"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./admin-action-button.module.css";

type AdminActionButtonProps = {
  label: string;
  apiPath: string;
  method?: "POST" | "PATCH";
  body?: Record<string, unknown>;
  variant?: "primary" | "danger" | "secondary";
  confirmMessage?: string;
  onSuccess?: () => void;
  disabled?: boolean;
};

export function AdminActionButton({
  label,
  apiPath,
  method = "POST",
  body,
  variant = "primary",
  confirmMessage,
  onSuccess,
  disabled = false,
}: AdminActionButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiPath, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      onSuccess?.();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <button
        type="button"
        className={`${styles.button} ${styles[variant]} ${loading ? styles.loading : ""}`}
        onClick={handleClick}
        disabled={loading || disabled}
      >
        {loading ? "..." : label}
      </button>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}