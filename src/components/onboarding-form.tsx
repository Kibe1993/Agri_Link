"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { onboardingSchema, type OnboardingInput } from "@/schemas/profile.schema";
import type { County } from "@/types/auth.types";
import { getDashboardRoute } from "@/lib/routes";
import styles from "./onboarding-form.module.css";

type OnboardingPageProps = {
  counties: County[];
  clerkUserId: string;
};

const ACCOUNT_TYPE_OPTIONS: Array<{ value: OnboardingInput["account_type"]; label: string }> = [
  { value: "individual", label: "Individual" },
  { value: "business", label: "Business" },
  { value: "service_provider", label: "Service provider" },
];

const CAPABILITY_OPTIONS: Array<{ value: OnboardingInput["capabilities"][number]; label: string }> = [
  { value: "buyer", label: "Buyer" },
  { value: "individual_seller", label: "Individual seller" },
  { value: "business_seller", label: "Business seller" },
  { value: "service_provider", label: "Service provider" },
  { value: "supplier", label: "Supplier" },
  { value: "institution_representative", label: "Institution representative" },
];

export function OnboardingForm({ counties, clerkUserId }: OnboardingPageProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      account_type: "individual",
      capabilities: ["buyer"],
      business: null,
    },
  });

  const accountType = watch("account_type");
  const isBusiness = accountType === "business";

  async function onSubmit(values: OnboardingInput) {
    setSubmitError(null);
    try {
      const response = await fetch("/api/profile/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.message ?? "Onboarding failed");
      }
      router.push(getDashboardRoute(values.capabilities));
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Onboarding failed");
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <input type="hidden" name="clerk_user_id" value={clerkUserId} />

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Account type</legend>
        <div className={styles.radioGroup}>
          {ACCOUNT_TYPE_OPTIONS.map((option) => (
            <label key={option.value} className={styles.radioLabel}>
              <input
                type="radio"
                value={option.value}
                {...register("account_type")}
                className={styles.radioInput}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors.account_type && (
          <span className={styles.error}>{errors.account_type.message}</span>
        )}
      </fieldset>

      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Full name</span>
          <input className={styles.input} type="text" {...register("full_name")} />
          {errors.full_name && (
            <span className={styles.error}>{errors.full_name.message}</span>
          )}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Phone number</span>
          <input className={styles.input} type="tel" {...register("phone_number")} />
          {errors.phone_number && (
            <span className={styles.error}>{errors.phone_number.message}</span>
          )}
        </label>
      </div>

      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Email address</span>
          <input className={styles.input} type="email" {...register("email")} />
          {errors.email && <span className={styles.error}>{errors.email.message}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>County</span>
          <select className={styles.select} {...register("county_id")} defaultValue="">
            <option value="" disabled>
              Select county
            </option>
            {counties.map((county) => (
              <option key={county.id} value={county.id}>
                {county.name}
              </option>
            ))}
          </select>
          {errors.county_id && (
            <span className={styles.error}>{errors.county_id.message}</span>
          )}
        </label>
      </div>

      <label className={styles.field}>
        <span className={styles.label}>Town or locality</span>
        <input className={styles.input} type="text" {...register("locality")} />
        {errors.locality && <span className={styles.error}>{errors.locality.message}</span>}
      </label>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>I want to</legend>
        <div className={styles.checkboxGroup}>
          {CAPABILITY_OPTIONS.map((option) => (
            <label key={option.value} className={styles.checkboxLabel}>
              <input
                type="checkbox"
                value={option.value}
                {...register("capabilities")}
                className={styles.checkboxInput}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        {errors.capabilities && (
          <span className={styles.error}>{errors.capabilities.message}</span>
        )}
      </fieldset>

      {isBusiness && (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Business details</legend>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Business name</span>
              <input className={styles.input} type="text" {...register("business.business_name")} />
              {errors.business?.business_name && (
                <span className={styles.error}>{errors.business.business_name.message}</span>
              )}
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Business type</span>
              <input className={styles.input} type="text" {...register("business.business_type")} />
              {errors.business?.business_type && (
                <span className={styles.error}>{errors.business.business_type.message}</span>
              )}
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Business phone</span>
              <input className={styles.input} type="tel" {...register("business.business_phone")} />
              {errors.business?.business_phone && (
                <span className={styles.error}>{errors.business.business_phone.message}</span>
              )}
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Business email</span>
              <input
                className={styles.input}
                type="email"
                {...register("business.business_email")}
              />
              {errors.business?.business_email && (
                <span className={styles.error}>{errors.business.business_email.message}</span>
              )}
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.label}>Business location</span>
            <input
              className={styles.input}
              type="text"
              {...register("business.business_location")}
            />
            {errors.business?.business_location && (
              <span className={styles.error}>{errors.business.business_location.message}</span>
            )}
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Business description (optional)</span>
            <textarea
              className={styles.textarea}
              rows={3}
              {...register("business.business_description")}
            />
          </label>
        </fieldset>
      )}

      {submitError && <span className={styles.error}>{submitError}</span>}

      <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Complete onboarding"}
      </button>
    </form>
  );
}