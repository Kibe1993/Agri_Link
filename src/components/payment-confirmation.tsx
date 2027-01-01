"use client";

import { useState } from "react";
import styles from "./payment-confirmation.module.css";

type PaymentConfirmationProps = {
  cost: number;
  creditCost: number;
  currency: string;
  creditsAvailable: number;
  subscriptionActive: boolean;
  disabled: boolean;
};

export function PaymentConfirmation({
  cost,
  creditCost,
  currency,
  creditsAvailable,
  subscriptionActive,
  disabled,
}: PaymentConfirmationProps) {
  const hasEnoughCredits = creditsAvailable >= creditCost && creditCost > 0;
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "credit">(
    hasEnoughCredits ? "credit" : "mpesa",
  );
  const [confirmed, setConfirmed] = useState(false);

  if (subscriptionActive) {
    return (
      <div className={styles.container}>
        <h2 className={styles.title}>Payment</h2>
        <p className={styles.subscriptionNote}>
          Your subscription covers this post — no additional payment required.
        </p>
      </div>
    );
  }

  if (cost === 0) {
    return null;
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Payment confirmation</h2>
      <div className={styles.costBreakdown}>
        <div className={styles.costRow}>
          <span>Cost:</span>
          <span className={styles.costValue}>{currency} {cost}</span>
        </div>
        <div className={styles.costRow}>
          <span>Credits needed:</span>
          <span className={styles.costValue}>{creditCost}</span>
        </div>
      </div>
      <div className={styles.options}>
        <label className={styles.option}>
          <input
            type="radio"
            name="payment"
            value="mpesa"
            checked={paymentMethod === "mpesa"}
            onChange={() => setPaymentMethod("mpesa")}
          />
          <span>Pay with M-Pesa</span>
        </label>
        {hasEnoughCredits && (
          <label className={styles.option}>
            <input
              type="radio"
              name="payment"
              value="credit"
              checked={paymentMethod === "credit"}
              onChange={() => setPaymentMethod("credit")}
            />
            <span>Use {creditCost} credit{creditCost !== 1 ? "s" : ""} ({creditsAvailable} available)</span>
          </label>
        )}
        {creditsAvailable > 0 && !hasEnoughCredits && (
          <p className={styles.stkNote}>
            You have {creditsAvailable} credit{creditsAvailable !== 1 ? "s" : ""}, but this listing needs {creditCost}.
            Buy more credits or pay with M-Pesa.
          </p>
        )}
      </div>
      {paymentMethod === "mpesa" && !confirmed && (
        <p className={styles.stkNote}>
          An M-Pesa prompt will be sent to your phone after you confirm.
        </p>
      )}
      <button
        type="button"
        className={styles.confirm}
        disabled={disabled}
        onClick={() => setConfirmed(true)}
      >
        {confirmed ? "Waiting for payment..." : "Confirm and pay"}
      </button>
      {confirmed && paymentMethod === "mpesa" && (
        <p className={styles.waiting}>
          Check your phone for the M-Pesa prompt. If it doesn&apos;t arrive, try again.
        </p>
      )}
    </div>
  );
}