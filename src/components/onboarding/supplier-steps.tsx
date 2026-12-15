"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { supplierOnboardingSchema, type SupplierOnboardingInput } from "@/schemas/onboarding.schema";
import type { County } from "@/types/auth.types";
import styles from "./onboarding-steps.module.css";

type SupplierStepsProps = {
  counties: County[];
  onSubmit: (data: SupplierOnboardingInput) => void;
};

export function SupplierSteps({ counties, onSubmit }: SupplierStepsProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SupplierOnboardingInput>({
    resolver: zodResolver(supplierOnboardingSchema),
    defaultValues: {
      supplied_categories: [],
    } as Partial<SupplierOnboardingInput>,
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
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Business details</legend>
        <div className={styles.fieldRow}>
          <label className={styles.field}>
            <span className={styles.label}>Business name</span>
            <input className={styles.input} type="text" {...register("business_name")} />
            {errors.business_name && <span className={styles.error}>{errors.business_name.message}</span>}
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Business phone</span>
            <input className={styles.input} type="tel" {...register("business_phone")} />
            {errors.business_phone && <span className={styles.error}>{errors.business_phone.message}</span>}
          </label>
        </div>
        <div className={styles.fieldRow}>
          <label className={styles.field}>
            <span className={styles.label}>Business email</span>
            <input className={styles.input} type="email" {...register("business_email")} />
            {errors.business_email && <span className={styles.error}>{errors.business_email.message}</span>}
          </label>
          <label className={styles.field}>
            <span className={styles.label}>Business location</span>
            <input className={styles.input} type="text" {...register("business_location")} />
            {errors.business_location && <span className={styles.error}>{errors.business_location.message}</span>}
          </label>
        </div>
        <label className={styles.field}>
          <span className={styles.label}>Business description (optional)</span>
          <textarea className={styles.textarea} rows={3} {...register("business_description")} />
        </label>
      </fieldset>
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