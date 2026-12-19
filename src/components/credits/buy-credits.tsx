"use client";

import { useState } from "react";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import type { CreditPackage } from "@/types/payment.types";
import styles from "./buy-credits.module.css";

type BuyCreditsProps = {
  packages: CreditPackage[];
  username: string;
};

type PurchaseState = {
  status: "idle" | "loading" | "success" | "error";
  packageId: string | null;
  message: string;
};

export function BuyCredits({ packages, username }: BuyCreditsProps) {
  const [state, setState] = useState<PurchaseState>({
    status: "idle",
    packageId: null,
    message: "",
  });

  async function handlePurchase(pkg: CreditPackage) {
    setState({
      status: "loading",
      packageId: pkg.id,
      message: "",
    });

    try {
      const response = await fetch(`/api/profile/${username}/credits/purchase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credit_package_id: pkg.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        setState({
          status: "error",
          packageId: pkg.id,
          message: data.error ?? "Failed to initiate purchase",
        });
        return;
      }

      setState({
        status: "success",
        packageId: pkg.id,
        message: data.customerMessage ?? "Check your phone for the M-Pesa prompt to complete payment.",
      });
    } catch {
      setState({
        status: "error",
        packageId: pkg.id,
        message: "Network error. Please try again.",
      });
    }
  }

  if (packages.length === 0) {
    return <p className={styles.empty}>No credit packages available.</p>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.packages}>
        {packages.map((pkg) => {
          const isLoading = state.status === "loading" && state.packageId === pkg.id;
          const isSuccess = state.status === "success" && state.packageId === pkg.id;
          const isError = state.status === "error" && state.packageId === pkg.id;

          return (
            <div key={pkg.id} className={styles.packageCard}>
              <h3 className={styles.packageName}>{pkg.display_name}</h3>
              <p className={styles.packagePrice}>KES {pkg.price.toLocaleString()}</p>
              <p className={styles.packageCredits}>{pkg.credits} credit{pkg.credits !== 1 ? "s" : ""}</p>
              <p className={styles.perCredit}>
                KES {(pkg.price / pkg.credits).toFixed(2)} per credit
              </p>

              {isSuccess ? (
                <div className={styles.successBox}>
                  <CheckCircle2 className={styles.successIcon} />
                  <p className={styles.successText}>{state.message}</p>
                </div>
              ) : isError ? (
                <div className={styles.errorBox}>
                  <AlertCircle className={styles.errorIcon} />
                  <p className={styles.errorText}>{state.message}</p>
                  <button
                    type="button"
                    className={styles.retryButton}
                    onClick={() => handlePurchase(pkg)}
                  >
                    Try again
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.buyButton}
                  onClick={() => handlePurchase(pkg)}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className={styles.spinner} />
                      Initiating...
                    </>
                  ) : (
                    "Buy with M-Pesa"
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}