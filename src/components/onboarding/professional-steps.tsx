"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { professionalOnboardingSchema, type ProfessionalOnboardingInput } from "@/schemas/onboarding.schema";
import type { County } from "@/types/auth.types";
import styles from "./onboarding-steps.module.css";

type ProfessionalStepsProps = {
  counties: County[];
  onSubmit: (data: ProfessionalOnboardingInput) => void;
};

export function ProfessionalSteps({ counties, onSubmit }: ProfessionalStepsProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfessionalOnboardingInput>({
    resolver: zodResolver(professionalOnboardingSchema),
    defaultValues: {
      service_coverage_areas: [],
    } as Partial<ProfessionalOnboardingInput>,
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Full name</span>
          <input className={styles.input} type="text" {...register("full_name")} />
          {errors.full_name && <span className={styles.error}>{errors.full_name.message}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Phone number</span>
          <input className={styles.input} type="tel" {...register("phone_number")} />
          {errors.phone_number && <span className={styles.error}>{errors.phone_number.message}</span>}
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Specialisation</span>
          <input className={styles.input} type="text" {...register("specialisation")} />
          {errors.specialisation && <span className={styles.error}>{errors.specialisation.message}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Years of experience</span>
          <input className={styles.input} type="number" {...register("years_of_experience", { valueAsNumber: true })} />
        </label>
      </div>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Qualifications</span>
          <textarea className={styles.textarea} rows={2} {...register("qualifications")} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Certifications</span>
          <textarea className={styles.textarea} rows={2} {...register("certifications")} />
        </label>
      </div>
      <label className={styles.field}>
        <span className={styles.label}>Registration number (optional)</span>
        <input className={styles.input} type="text" {...register("registration_number")} />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>County</span>
        <select className={styles.select} {...register("county_id")} defaultValue="">
          <option value="" disabled>Select county</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {errors.county_id && <span className={styles.error}>{errors.county_id.message}</span>}
      </label>
      <button type="submit" className={styles.submitButton}>Continue</button>
    </form>
  );
}