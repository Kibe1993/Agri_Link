"use client";

import { useState, useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { onboardingSchema, type OnboardingInput } from "@/schemas/profile.schema";
import type { County } from "@/types/auth.types";
import { useFormDraft } from "@/lib/hooks/use-form-draft";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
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
    control,
    reset,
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

  // --- Draft persistence: restore on mount, save on changes, clear on submit ---
  const { saveDraft, loadDraft, clearDraft } = useFormDraft<OnboardingInput>(
    "agrilink:onboarding-draft",
  );

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      reset(draft);
    }
  }, [loadDraft, reset]);

  const formValues = watch();
  useEffect(() => {
    saveDraft(formValues);
  }, [formValues, saveDraft]);

  const accountType = useWatch({ control, name: "account_type" });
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
      clearDraft();
      router.push("/profile");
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
        <FormField label="Full name" htmlFor="full_name" error={errors.full_name?.message} required>
          <input id="full_name" className={styles.input} type="text" {...register("full_name")} />
        </FormField>
        <FormField
          label="Phone number"
          htmlFor="phone_number"
          error={errors.phone_number?.message}
          required
        >
          <input
            id="phone_number"
            className={styles.input}
            type="tel"
            {...register("phone_number")}
          />
        </FormField>
      </div>

      <div className={styles.fieldRow}>
        <FormField label="Email address" htmlFor="email" error={errors.email?.message} required>
          <input id="email" className={styles.input} type="email" {...register("email")} />
        </FormField>
        <FormField label="County" htmlFor="county_id" error={errors.county_id?.message} required>
          <select
            id="county_id"
            className={styles.select}
            {...register("county_id")}
            defaultValue=""
          >
            <option value="" disabled>
              Select county
            </option>
            {counties.map((county) => (
              <option key={county.id} value={county.id}>
                {county.name}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        label="Town or locality"
        htmlFor="locality"
        error={errors.locality?.message}
        required
      >
        <input id="locality" className={styles.input} type="text" {...register("locality")} />
      </FormField>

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
            <FormField
              label="Business name"
              htmlFor="business_name"
              error={errors.business?.business_name?.message}
              required
            >
              <input
                id="business_name"
                className={styles.input}
                type="text"
                {...register("business.business_name")}
              />
            </FormField>
            <FormField
              label="Business type"
              htmlFor="business_type"
              error={errors.business?.business_type?.message}
              required
            >
              <input
                id="business_type"
                className={styles.input}
                type="text"
                {...register("business.business_type")}
              />
            </FormField>
          </div>
          <div className={styles.fieldRow}>
            <FormField
              label="Business phone"
              htmlFor="business_phone"
              error={errors.business?.business_phone?.message}
              required
            >
              <input
                id="business_phone"
                className={styles.input}
                type="tel"
                {...register("business.business_phone")}
              />
            </FormField>
            <FormField
              label="Business email"
              htmlFor="business_email"
              error={errors.business?.business_email?.message}
              required
            >
              <input
                id="business_email"
                className={styles.input}
                type="email"
                {...register("business.business_email")}
              />
            </FormField>
          </div>
          <FormField
            label="Business location"
            htmlFor="business_location"
            error={errors.business?.business_location?.message}
            required
          >
            <input
              id="business_location"
              className={styles.input}
              type="text"
              {...register("business.business_location")}
            />
          </FormField>
          <FormField label="Business description (optional)" htmlFor="business_description">
            <textarea
              id="business_description"
              className={styles.textarea}
              rows={3}
              {...register("business.business_description")}
            />
          </FormField>
        </fieldset>
      )}

      {submitError && <span className={styles.error}>{submitError}</span>}

      <Button type="submit" variant="primary" fullWidth loading={isSubmitting}>
        {isSubmitting ? "Saving…" : "Complete onboarding"}
      </Button>
    </form>
  );
}