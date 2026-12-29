"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, CheckCircle2, AlertCircle, Coins, Phone } from "lucide-react";
import type { CreditPackage, InitiatePaymentResult, Payment } from "@/types/payment.types";
import styles from "./buy-credits.module.css";

type BuyCreditsProps = {
  username: string;
};

type PurchaseState = "idle" | "initiating" | "polling" | "done" | "failed";

/**
 * Shared credit-purchase UI for the web credits page.
 *
 * Uses the SAME endpoints as the mobile credit-purchase screen:
 *   - GET  /api/credit-packages      (eligible packages)
 *   - POST /api/payments/initiate     (initiate M-Pesa STK push)
 *   - GET  /api/payments/[id]         (poll status, server reconciles after 5s)
 *
 * Status checks match the mobile PaymentStatusPoller exactly:
 *   - success: status === "successful" && fulfilment_status === "fulfilled"
 *   - failure: status === "failed" | "cancelled" | "reversed"
 *   - poll interval: 3s (same as mobile usePaymentStatus)
 */
export function BuyCredits({ username }: BuyCreditsProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [state, setState] = useState<PurchaseState>("idle");
  const [message, setMessage] = useState<string>("");
  const [pollingPaymentId, setPollingPaymentId] = useState<string | null>(null);

  const { data: packages, isLoading } = useQuery<CreditPackage[]>({
    queryKey: ["credit-packages"],
    queryFn: async () => {
      const res = await fetch("/api/credit-packages", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load credit packages");
      const body = (await res.json()) as { packages: CreditPackage[] };
      return body.packages ?? [];
    },
    staleTime: 60_000,
    retry: 1,
  });

  const purchaseMutation = useMutation({
    mutationFn: async (packageId: string): Promise<InitiatePaymentResult> => {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credit_package_id: packageId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to initiate purchase");
      }
      return (await res.json()) as InitiatePaymentResult;
    },
    onSuccess: (data) => {
      setState("polling");
      setMessage(data.customerMessage ?? "Check your phone for the M-Pesa prompt.");
      setPollingPaymentId(data.paymentId);
      startPolling(data.paymentId);
    },
    onError: (err: Error) => {
      setState("failed");
      setMessage(err.message);
    },
  });

  const startPolling = useCallback(
    (paymentId: string) => {
      let attempts = 0;
      const maxAttempts = 60; // 3 minutes at 3s intervals (matches mobile)
      const interval = setInterval(async () => {
        attempts++;
        try {
          const res = await fetch(`/api/payments/${paymentId}`, { cache: "no-store" });
          if (!res.ok) {
            clearInterval(interval);
            setState("failed");
            setMessage("Failed to check payment status.");
            setPollingPaymentId(null);
            return;
          }
          const body = (await res.json()) as { payment?: Payment };
          const payment = body.payment;
          if (!payment) return;

          // Success: status === "successful" && fulfilment_status === "fulfilled"
          // (matches mobile PaymentStatusPoller exactly)
          if (
            payment.status === "successful" &&
            payment.fulfilment_status === "fulfilled"
          ) {
            clearInterval(interval);
            setState("done");
            setMessage("Payment received! Credits added to your account.");
            setPollingPaymentId(null);
            queryClient.invalidateQueries({ queryKey: ["credit-balance", username] });
            queryClient.invalidateQueries({ queryKey: ["credit-transactions", username] });
            router.refresh();
          } else if (
            payment.status === "failed" ||
            payment.status === "cancelled" ||
            payment.status === "reversed"
          ) {
            clearInterval(interval);
            setState("failed");
            setMessage(
              payment.failure_reason ??
                "Payment was not completed. Please try again.",
            );
            setPollingPaymentId(null);
          } else if (attempts >= maxAttempts) {
            clearInterval(interval);
            setState("failed");
            setMessage(
              "Payment timed out. If money was deducted, credits will be added automatically.",
            );
            setPollingPaymentId(null);
          }
        } catch {
          // Keep polling on transient errors
        }
      }, 3_000); // 3s — matches mobile usePaymentStatus
    },
    [queryClient, router, username],
  );

  const handlePurchase = useCallback(
    (pkg: CreditPackage) => {
      if (purchaseMutation.isPending || state === "polling") return;
      setState("initiating");
      setMessage("");
      purchaseMutation.mutate(pkg.id);
    },
    [purchaseMutation, state],
  );

  const handleReset = useCallback(() => {
    setState("idle");
    setMessage("");
    setPollingPaymentId(null);
  }, []);

  if (isLoading) {
    return (
      <div className={styles.section}>
        <h2 className={styles.heading}>Buy credits</h2>
        <div className={styles.loading}>
          <Loader2 className={styles.spinner} />
          <span>Loading packages…</span>
        </div>
      </div>
    );
  }

  if (!packages || packages.length === 0) {
    return null;
  }

  return (
    <div className={styles.section}>
      <h2 className={styles.heading}>Buy credits</h2>
      <p className={styles.subtitle}>
        Purchase credits to publish listings at a discount. Payment is via M-Pesa.
      </p>

      {state === "done" ? (
        <div className={styles.alertSuccess}>
          <CheckCircle2 className={styles.alertIcon} />
          <span>{message}</span>
        </div>
      ) : state === "failed" ? (
        <div className={styles.alertError}>
          <AlertCircle className={styles.alertIcon} />
          <span>{message}</span>
          <button type="button" className={styles.retryBtn} onClick={handleReset}>
            Try again
          </button>
        </div>
      ) : state === "polling" ? (
        <div className={styles.alertPending}>
          <Phone className={styles.alertIcon} />
          <span>{message}</span>
          <Loader2 className={styles.spinnerSmall} />
          <span className={styles.pollingText}>Waiting for confirmation…</span>
        </div>
      ) : (
        <div className={styles.packages}>
          {packages.map((pkg) => (
            <button
              key={pkg.id}
              type="button"
              className={styles.packageCard}
              onClick={() => handlePurchase(pkg)}
              disabled={purchaseMutation.isPending}
            >
              <div className={styles.packageCredits}>
                <Coins className={styles.coinIcon} />
                <span className={styles.creditCount}>{pkg.credits}</span>
                <span className={styles.creditLabel}>
                  credit{pkg.credits !== 1 ? "s" : ""}
                </span>
              </div>
              <div className={styles.packagePrice}>
                {pkg.currency} {pkg.price.toLocaleString()}
              </div>
              <div className={styles.packageName}>{pkg.display_name}</div>
            </button>
          ))}
          {purchaseMutation.isPending && (
            <div className={styles.initiating}>
              <Loader2 className={styles.spinner} />
              <span>Initiating M-Pesa payment…</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}