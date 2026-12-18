"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { simplifiedOnboardingSchema, type SimplifiedOnboardingInput } from "@/schemas/unified-profile.schema";
import styles from "./simplified-onboarding-form.module.css";

type SimplifiedOnboardingFormProps = {
  defaultPhone?: string | null;
  defaultFullName?: string | null;
};

export function SimplifiedOnboardingForm({ defaultPhone, defaultFullName }: SimplifiedOnboardingFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SimplifiedOnboardingInput>({
    resolver: zodResolver(simplifiedOnboardingSchema),
    defaultValues: {
      full_name: defaultFullName ?? "",
      profile_image_url: null,
      phone_number: defaultPhone ?? null,
      locality: null,
      profile_description: null,
    },
  });

  async function onSubmit(values: SimplifiedOnboardingInput) {
    setSubmitError(null);
    try {
      const response = await fetch("/api/onboarding/simplified", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to complete onboarding");
      }

      router.push("/profile");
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
        <label className={styles.label} htmlFor="phone_number">
          Phone number <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="phone_number"
          className={styles.input}
          type="tel"
          maxLength={20}
          {...register("phone_number")}
        />
        {errors.phone_number && <span className={styles.error}>{errors.phone_number.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="locality">
          General location <span className={styles.optional}>(optional)</span>
        </label>
        <input
          id="locality"
          className={styles.input}
          type="text"
          maxLength={200}
          placeholder="e.g. Nairobi, Kiambu, Eldoret..."
          {...register("locality")}
        />
        {errors.locality && <span className={styles.error}>{errors.locality.message}</span>}
      </div>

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