"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle, CheckCircle2, ChevronDown, Phone } from "lucide-react";
import { PhoneNumberPrompt } from "./phone-number-prompt";
import styles from "./publish-button.module.css";

const PAYMENT_POLL_INTERVAL_MS = 3_000;
const PAYMENT_POLL_MAX_ATTEMPTS = 60;

type PublishButtonProps = {
  listingId: string;
  isCommercial: boolean;
  variant?: "primary" | "compact";
  onPublished?: () => void;
  onError?: (message: string) => void;
};

type PendingState = {
  fee: number;
  paymentId: string;
  customerMessage: string;
};

type InlineMessage = {
  kind: "info" | "error" | "payment";
  text: string;
};

export function PublishButton({
  listingId,
  isCommercial,
  variant = "primary",
  onPublished,
  onError,
}: PublishButtonProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pending, setPending] = useState<PendingState | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<"polling" | "confirmed" | "failed" | null>(null);
  const [inline, setInline] = useState<InlineMessage | null>(null);
  const [hidden, setHidden] = useState(false);
  const [showPhonePrompt, setShowPhonePrompt] = useState(false);
  const [showPhoneField, setShowPhoneField] = useState(false);
  const [overridePhone, setOverridePhone] = useState("");
  const inFlight = useRef(false);


  useEffect(() => {
    if (!pending || paymentStatus !== "polling") return;

    let cancelled = false;
    let attempt = 0;

    const poll = async () => {
      if (cancelled || !pending) return;
      attempt++;
      if (attempt > PAYMENT_POLL_MAX_ATTEMPTS) {
        setPaymentStatus("failed");
        setInline({
          kind: "error",
          text: "Payment confirmation timed out. If you completed the M-Pesa payment, your listing will be published automatically within a few minutes.",
        });
        return;
      }

      try {
        const res = await fetch(`/api/payments/${pending.paymentId}`);
        if (!res.ok) return;
        const body = (await res.json()) as {
          payment?: { status?: string; fulfilment_status?: string };
        };
        const status = body.payment?.status;
        const fulfilmentStatus = body.payment?.fulfilment_status;
        // Unified success check: both status and fulfilment must be complete.
        // This matches the mobile implementation.
        if (status === "successful" && fulfilmentStatus === "fulfilled") {
          if (cancelled) return;
          setPaymentStatus("confirmed");
          setInline({ kind: "info", text: "Payment confirmed. Listing published." });
          onPublished?.();
          router.refresh();
        } else if (status === "failed" || status === "cancelled" || status === "reversed") {
          // Unified failure check: includes cancelled and reversed (matches mobile).
          if (cancelled) return;
          setPaymentStatus("failed");
          setInline({ kind: "error", text: `Payment ${status}. Please try again.` });
        }
      } catch {
        // transient network error — keep polling
      }
    };

    poll();
    const interval = setInterval(poll, PAYMENT_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [pending, paymentStatus, onPublished, router]);

  const handleClick = async (overridePhone?: string) => {
    if (inFlight.current || isSubmitting) return;
    inFlight.current = true;
    setIsSubmitting(true);
    setInline(null);
    setPending(null);
    setShowPhonePrompt(false);

    console.info("publication.button.clicked", {
      listing_id: listingId,
      is_commercial: isCommercial,
    });

    try {
      const response = await fetch(`/api/listings/${listingId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(overridePhone ? { phone_number: overridePhone } : {}),
      });

      if (response.status === 401) {
        router.push(`/sign-in?redirect_url=/listings/${listingId}`);
        return;
      }

      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }

      const data = body as {
        status?: string;
        paymentId?: string;
        fee?: number;
        customerMessage?: string;
        error?: string;
        details?: unknown;
      } | null;

      if (response.ok && data?.status === "active") {
        setInline({ kind: "info", text: "Listing published." });
        onPublished?.();
        router.refresh();
        return;
      }

      if (response.ok && data?.status === "pending" && data.paymentId && data.fee != null) {
        setPaymentStatus("polling");
        setPending({
          fee: data.fee,
          paymentId: data.paymentId,
          customerMessage: data.customerMessage ?? "Check your phone to complete the M-Pesa payment.",
        });
        return;
      }

      if (response.status === 402) {
        setInline({
          kind: "payment",
          text: "No credits available. Pay the listing fee or purchase credits to publish.",
        });
        return;
      }

      if (response.status === 422) {
        if (data?.error && /status/i.test(data.error)) {
          setHidden(true);
          return;
        }
        setInline({ kind: "error", text: "Validation failed. Please retry." });
        return;
      }

      if (!response.ok) {
        const message = data?.error ?? "Failed to publish listing.";
        if (/phone number/i.test(message)) {
          setShowPhonePrompt(true);
          setInline(null);
        } else {
          setInline({ kind: "error", text: message });
          onError?.(message);
        }
        return;
      }

      setInline({ kind: "error", text: "Unexpected response from server." });
    } catch {
      setInline({
        kind: "error",
        text: "Network error — please retry.",
      });
    } finally {
      inFlight.current = false;
      setIsSubmitting(false);
    }
  };

  if (hidden) return null;

  const variantClass = variant === "compact" ? styles.compact : styles.primary;

  return (
    <div className={styles.container}>
      {variant === "primary" && !pending && !showPhonePrompt && (
        <details className={styles.phoneDetails} onToggle={(e) => setShowPhoneField(e.currentTarget.open)}>
          <summary className={styles.phoneSummary}>
            <Phone size={13} />
            <span>{showPhoneField ? "Hide phone override" : "Use different M-Pesa number"}</span>
            <ChevronDown size={13} className={styles.chevron} />
          </summary>
          <div className={styles.phoneField}>
            <input
              type="tel"
              className={styles.phoneInput}
              placeholder="e.g. 254712345678 (leave blank to use profile number)"
              value={overridePhone}
              onChange={(e) => setOverridePhone(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
        </details>
      )}
      <button
        type="button"
        className={`${styles.button} ${variantClass}`}
        onClick={() => void handleClick(overridePhone.trim() || undefined)}
        disabled={isSubmitting}
        aria-busy={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 size={15} className={styles.spinner} />
            Publishing…
          </>
        ) : (
          "Publish"
        )}
      </button>

      {pending && (
        <div className={`${styles.message} ${styles.payment}`} role="status">
          {paymentStatus === "confirmed" ? (
            <CheckCircle2 size={14} />
          ) : paymentStatus === "failed" ? (
            <AlertCircle size={14} />
          ) : (
            <Loader2 size={14} className={styles.spinner} />
          )}
          <span>
            {paymentStatus === "confirmed"
              ? "Payment confirmed. Your listing is now live."
              : paymentStatus === "failed"
                ? "Payment failed or timed out. Please try again."
                : `Pay KES ${pending.fee.toLocaleString()} via M-Pesa. ${pending.customerMessage}`}
          </span>
        </div>
      )}

      {inline && (
        <div
          className={`${styles.message} ${inline.kind === "error" ? styles.error : inline.kind === "payment" ? styles.payment : styles.info}`}
          role={inline.kind === "error" ? "alert" : "status"}
        >
          {inline.kind === "error" && <AlertCircle size={14} />}
          <span>{inline.text}</span>
          {inline.kind === "payment" && (
            <button
              type="button"
              className={styles.creditLink}
              onClick={() => router.push("/credits")}
            >
              Purchase credits
            </button>
          )}
        </div>
      )}

      {showPhonePrompt && (
        <PhoneNumberPrompt
          listingId={listingId}
          onSaved={(phoneNumber) => {
            setShowPhonePrompt(false);
            void handleClick(phoneNumber);
          }}
        />
      )}
    </div>
  );
}