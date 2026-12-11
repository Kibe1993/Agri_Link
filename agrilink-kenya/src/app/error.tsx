"use client";

import { useEffect } from "react";
import { RefreshCw } from "lucide-react";
import styles from "./error.module.css";

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("Route error:", error.message, error.digest);
  }, [error]);

  return (
    <div className={styles.container} role="alert">
      <h1 className={styles.title}>Something went wrong</h1>
      <p className={styles.message}>
        We could not load this page. Please try again.
      </p>
      <button type="button" className={styles.retryButton} onClick={reset}>
        <RefreshCw aria-hidden="true" />
        Try again
      </button>
    </div>
  );
}