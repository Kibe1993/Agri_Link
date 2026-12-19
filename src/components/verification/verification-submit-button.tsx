"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import styles from "./verification-submit-button.module.css";

type VerificationType = "business" | "professional" | "institution";

type VerificationSubmitButtonProps = {
  verificationType: VerificationType;
  organisationId?: string | null;
  label?: string;
};

export function VerificationSubmitButton({
  verificationType,
  organisationId,
  label = "Start verification",
}: VerificationSubmitButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/verification/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            verification_type: verificationType,
            organisation_id: organisationId ?? null,
          }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          const message = data?.error ?? "Failed to start verification";
          setError(message);
          return;
        }

        router.refresh();
      } catch {
        setError("Network error. Please try again.");
      }
    });
  }

  return (
    <div className={styles.container}>
      <Button
        type="button"
        variant="primary"
        onClick={handleClick}
        disabled={isPending}
      >
        {isPending ? "Submitting…" : label}
      </Button>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}