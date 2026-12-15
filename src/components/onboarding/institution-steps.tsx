"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { institutionOnboardingSchema, type InstitutionOnboardingInput } from "@/schemas/onboarding.schema";
import styles from "./onboarding-steps.module.css";

type InstitutionStepsProps = {
  organisations: Array<{ id: string; name: string }>;
  onSubmit: (data: InstitutionOnboardingInput) => void;
};

export function InstitutionSteps({ organisations, onSubmit }: InstitutionStepsProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InstitutionOnboardingInput>({
    resolver: zodResolver(institutionOnboardingSchema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>Organisation</span>
        <select className={styles.select} {...register("organisation_id")} defaultValue="">
          <option value="" disabled>Select your organisation</option>
          {organisations.map((org) => (
            <option key={org.id} value={org.id}>{org.name}</option>
          ))}
        </select>
        {errors.organisation_id && <span className={styles.error}>{errors.organisation_id.message}</span>}
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Your role in the organisation</span>
        <input className={styles.input} type="text" {...register("role_in_organisation")} />
        {errors.role_in_organisation && <span className={styles.error}>{errors.role_in_organisation.message}</span>}
      </label>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Contact phone</span>
          <input className={styles.input} type="tel" {...register("contact_phone")} />
          {errors.contact_phone && <span className={styles.error}>{errors.contact_phone.message}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Contact email</span>
          <input className={styles.input} type="email" {...register("contact_email")} />
          {errors.contact_email && <span className={styles.error}>{errors.contact_email.message}</span>}
        </label>
      </div>
      <button type="submit" className={styles.submitButton}>Continue</button>
    </form>
  );
}