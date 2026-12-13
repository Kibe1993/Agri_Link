"use client";

import { useState, useEffect, useCallback } from "react";
import { Phone, CheckCircle, XCircle, Loader2 } from "lucide-react";
import type { InitiatePaymentInput } from "@/types/payment.types";
import styles from "./payment-prompt.module.css";

type Props = {
  input: InitiatePaymentInput;
  onSuccess: () => void;
  onCancel: () => void;
};

type PaymentState = "idle" | "initiating" | "pending" | "success" | "error";

export function PaymentPrompt({ input, onSuccess, onCancel }: Props) {
  const [state, setState] = useState<PaymentState>("initiating");
  const [error, setError] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);

  const runInitiate = useCallback(async () => {
    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Failed to initiate payment");
      }

      const data = (await res.json()) as { paymentId: string };
      setPaymentId(data.paymentId);
      setState("pending");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
      setState("error");
    }
  }, [input]);

  const initiate = useCallback(() => {
    setState("initiating");
    setError(null);
    setElapsed(0);
    void runInitiate();
  }, [runInitiate]);

  useEffect(() => {
    // Pre-existing: kicks off async payment initiation on mount. The setState calls
    // inside runInitiate all occur after `await fetch`, so they are not synchronous,
    // but the React Compiler conservatively traces the useCallback. This component is
    // scheduled for rewrite in Phase 3 (P3-007 wizard final submit / PaymentPrompt).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void runInitiate();
  }, [runInitiate]);

  useEffect(() => {
    if (state !== "pending") return;
    const interval = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [state]);

  useEffect(() => {
    if (state !== "pending" || !paymentId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payments/${paymentId}`);
        if (!res.ok) return;
        const data = (await res.json()) as { payment: { status: string; failure_reason?: string } };
        if (data.payment.status === "successful") {
          setState("success");
        } else if (data.payment.status === "failed") {
          setError(data.payment.failure_reason ?? "Payment failed");
          setState("error");
        }
      } catch {
        // Keep polling
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [state, paymentId]);

  useEffect(() => {
    if (state === "success") {
      const timer = setTimeout(onSuccess, 2000);
      return () => clearTimeout(timer);
    }
  }, [state, onSuccess]);

  if (state === "initiating") {
    return (
      <div className={styles.container}>
        <Loader2 className={styles.spinner} />
        <p className={styles.text}>Initiating payment…</p>
      </div>
    );
  }

  if (state === "pending") {
    return (
      <div className={styles.container}>
        <Phone className={styles.phoneIcon} />
        <h3 className={styles.title}>Check your phone</h3>
        <p className={styles.text}>
          Enter your M-Pesa PIN to complete the payment.
        </p>
        <div className={styles.timeoutBar}>
          <div
            className={styles.timeoutFill}
            style={{ width: `${Math.min((elapsed / 60) * 100, 100)}%` }}
          />
        </div>
        <p className={styles.hint}>{elapsed}s elapsed</p>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>
          Cancel
        </button>
      </div>
    );
  }

  if (state === "success") {
    return (
      <div className={styles.container}>
        <CheckCircle className={styles.successIcon} />
        <h3 className={styles.title}>Payment successful</h3>
        <p className={styles.text}>Redirecting…</p>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={styles.container}>
        <XCircle className={styles.errorIcon} />
        <h3 className={styles.title}>Payment failed</h3>
        <p className={styles.text}>{error}</p>
        <button type="button" className={styles.retryButton} onClick={initiate}>
          Try again
        </button>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>
          Cancel
        </button>
      </div>
    );
  }

  return null;
}