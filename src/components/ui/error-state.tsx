"use client";

import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import styles from "./error-state.module.css";

type ErrorStateProps = {
  title?: string;
  message?: string;
  retry?: () => void;
  action?: ReactNode;
};

export function ErrorState({
  title = "Something went wrong",
  message = "An error occurred while loading this content.",
  retry,
  action,
}: ErrorStateProps) {
  return (
    <div className={styles.container} role="alert">
      <AlertCircle className={styles.icon} aria-hidden="true" />
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.message}>{message}</p>
      {retry ? (
        <button type="button" className={styles.retryButton} onClick={retry}>
          Try again
        </button>
      ) : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}