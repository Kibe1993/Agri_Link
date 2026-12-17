"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { simplifiedOnboardingSchema, type SimplifiedOnboardingInput } from "@/schemas/unified-profile.schema";
import type { County } from "@/types/auth.types";
import type { ActivityLabel } from "@/types/unified-profile.types";
import { ActivityMultiSelect } from "@/components/activity-multi-select";
import styles from "./simplified-onboarding-form.module.css";

type SimplifiedOnboardingFormProps = {
  counties: County[];
};

export function SimplifiedOnboardingForm({ counties }: SimplifiedOnboardingFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activities, setActivities] = useState<ActivityLabel[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SimplifiedOnboardingInput>({
    resolver: zodResolver(simplifiedOnboardingSchema),
    defaultValues: {
      full_name: "",
      profile_image_url: null,
      county_id: null,
      locality: null,
      profile_description: null,
      activities: [],
    },
  });

  async function onSubmit(values: SimplifiedOnboardingInput) {
    setSubmitError(null);
    try {
      const response = await fetch("/api/onboarding/simplified", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, activities: activities.length > 0 ? activities : undefined }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to complete onboarding");
      }

      router.push("/");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="full_name">
          Display name <span className={styles.required}>*</span>
        </label>
        <input
          id="full_name"
          className={styles.input}
          type="text"
          maxLength={200}
          {...register("full_name")}
        />
        {errors.full_name && <span className={styles.error}>{errors.full_name.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="county_id">
          County <span className={styles.required}>*</span>
        </label>
        <select id="county_id" className={styles.select} {...register("county_id")}>
          <option value="">Select your county</option>
          {counties.map((county) => (
            <option key={county.id} value={county.id}>
              {county.name}
            </option>
          ))}
        </select>
        {errors.county_id && <span className={styles.error}>{errors.county_id.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="locality">
          Town / Locality <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="locality"
          className={styles.input}
          type="text"
          maxLength={200}
          {...register("locality")}
        />
        {errors.locality && <span className={styles.error}>{errors.locality.message}</span>}
      </div>

      <ActivityMultiSelect value={activities} onChange={setActivities} optional />

      <div className={styles.field}>
        <label className={styles.label} htmlFor="profile_description">
          About you <span className={styles.optional}>(optional)</span>
        </label>
        <textarea
          id="profile_description"
          className={styles.textarea}
          maxLength={2000}
          rows={4}
          {...register("profile_description")}
        />
        {errors.profile_description && (
          <span className={styles.error}>{errors.profile_description.message}</span>
        )}
      </div>

      {submitError && <div className={styles.submitError}>{submitError}</div>}

      <button type="submit" className={styles.submit} disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Continue"}
      </button>
    </form>
  );
}