"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { listingContextOnboardingSchema, type ListingContextOnboardingInput } from "@/schemas/unified-profile.schema";
import type { MarketplaceActivity, ParticipationMode } from "@/types/unified-profile.types";
import styles from "./listing-context-onboarding-form.module.css";

const ACTIVITY_OPTIONS: { value: MarketplaceActivity; label: string }[] = [
  { value: "sell_produce", label: "Sell agricultural produce" },
  { value: "sell_livestock", label: "Sell livestock" },
  { value: "sell_inputs", label: "Sell agricultural inputs or products" },
  { value: "offer_services", label: "Offer agricultural services" },
  { value: "sell_equipment", label: "Sell agricultural equipment or machinery" },
  { value: "buy_produce", label: "Buy agricultural produce" },
  { value: "other", label: "Other" },
];

const PARTICIPATION_MODE_OPTIONS: { value: ParticipationMode; label: string }[] = [
  { value: "individual", label: "Individual" },
  { value: "business", label: "Business / Organisation" },
];

export function ListingContextOnboardingForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedActivities, setSelectedActivities] = useState<MarketplaceActivity[]>([]);

  const {
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ListingContextOnboardingInput>({
    resolver: zodResolver(listingContextOnboardingSchema),
    defaultValues: {
      activities: [],
      participation_mode: "individual",
    },
  });

  function toggleActivity(activity: MarketplaceActivity) {
    setSelectedActivities((prev) => {
      if (prev.includes(activity)) {
        return prev.filter((a) => a !== activity);
      }
      return [...prev, activity];
    });
  }

  async function onSubmit(values: ListingContextOnboardingInput) {
    setSubmitError(null);
    const submitValues = { ...values, activities: selectedActivities };
    if (selectedActivities.length === 0) {
      setSubmitError("Select at least one activity");
      return;
    }
    try {
      const response = await fetch("/api/onboarding/listing-context", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitValues),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to complete onboarding");
      }

      router.push("/create");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.field}>
        <label className={styles.label}>
          What do you intend to do on Agrilink? <span className={styles.required}>*</span>
        </label>
        <div className={styles.activityList}>
          {ACTIVITY_OPTIONS.map((option) => (
            <label key={option.value} className={styles.activityItem}>
              <input
                type="checkbox"
                checked={selectedActivities.includes(option.value)}
                onChange={() => toggleActivity(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {selectedActivities.length === 0 && (
          <span className={styles.error}>Select at least one activity</span>
        )}
      </div>

      <div className={styles.field}>
        <label className={styles.label}>
          Are you participating as an individual or on behalf of a business? <span className={styles.required}>*</span>
        </label>
        <div className={styles.radioGroup}>
          {PARTICIPATION_MODE_OPTIONS.map((option) => (
            <label key={option.value} className={styles.radioItem}>
              <input
                type="radio"
                name="participation_mode"
                value={option.value}
                defaultChecked={option.value === "individual"}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      {submitError && <div className={styles.submitError}>{submitError}</div>}

      <button type="submit" className={styles.submit} disabled={isSubmitting || selectedActivities.length === 0}>
        {isSubmitting ? "Saving..." : "Continue to Create"}
      </button>
    </form>
  );
}