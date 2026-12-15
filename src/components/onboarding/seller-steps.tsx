"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { sellerOnboardingSchema, type SellerOnboardingInput } from "@/schemas/onboarding.schema";
import type { County } from "@/types/auth.types";
import styles from "./onboarding-steps.module.css";

type SellerStepsProps = {
  counties: County[];
  isBusiness: boolean;
  onSubmit: (data: SellerOnboardingInput) => void;
};

export function SellerSteps({ counties, isBusiness, onSubmit }: SellerStepsProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SellerOnboardingInput>({
    resolver: zodResolver(sellerOnboardingSchema),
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
          <span className={styles.label}>County</span>
          <select className={styles.select} {...register("county_id")} defaultValue="">
            <option value="" disabled>Select county</option>
            {counties.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.county_id && <span className={styles.error}>{errors.county_id.message}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Town or locality</span>
          <input className={styles.input} type="text" {...register("locality")} />
        </label>
      </div>
      {isBusiness && (
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Business details</legend>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Business name</span>
              <input className={styles.input} type="text" {...register("business_name")} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Business type</span>
              <input className={styles.input} type="text" {...register("business_type")} />
            </label>
          </div>
          <div className={styles.fieldRow}>
            <label className={styles.field}>
              <span className={styles.label}>Business phone</span>
              <input className={styles.input} type="tel" {...register("business_phone")} />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Business email</span>
              <input className={styles.input} type="email" {...register("business_email")} />
            </label>
          </div>
          <label className={styles.field}>
            <span className={styles.label}>Business location</span>
            <input className={styles.input} type="text" {...register("business_location")} />
          </label>
        </fieldset>
      )}
      <button type="submit" className={styles.submitButton}>Continue</button>
    </form>
  );
}