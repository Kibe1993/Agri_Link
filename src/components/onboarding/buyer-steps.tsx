"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { buyerOnboardingSchema, type BuyerOnboardingInput } from "@/schemas/onboarding.schema";
import type { County } from "@/types/auth.types";
import styles from "./onboarding-steps.module.css";

type BuyerStepsProps = {
  counties: County[];
  onSubmit: (data: BuyerOnboardingInput) => void;
};

export function BuyerSteps({ counties, onSubmit }: BuyerStepsProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BuyerOnboardingInput>({
    resolver: zodResolver(buyerOnboardingSchema),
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
          <span className={styles.label}>Email (optional)</span>
          <input className={styles.input} type="email" {...register("email")} />
          {errors.email && <span className={styles.error}>{errors.email.message}</span>}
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
      </div>
      <label className={styles.field}>
        <span className={styles.label}>Town or locality</span>
        <input className={styles.input} type="text" {...register("locality")} />
      </label>
      <button type="submit" className={styles.submitButton}>Continue</button>
    </form>
  );
}