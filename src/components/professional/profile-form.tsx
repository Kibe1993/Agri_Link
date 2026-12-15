"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { professionalProfileSchema, type ProfessionalProfileInput } from "@/schemas/professional-profile.schema";
import type { ProfessionalProfile } from "@/services/professional-profile.service";
import styles from "./profile-form.module.css";

type Props = {
  initialData: ProfessionalProfile | null;
};

export function ProfessionalProfileForm({ initialData }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfessionalProfileInput>({
    resolver: zodResolver(professionalProfileSchema),
    defaultValues: {
      full_name: initialData?.full_name ?? "",
      phone_number: initialData?.phone_number ?? "",
      email: initialData?.email ?? "",
      county_id: initialData?.county_id ?? "",
      locality: initialData?.locality ?? "",
      specialisation: initialData?.specialisation ?? "",
      qualifications: initialData?.qualifications ?? "",
      certifications: initialData?.certifications ?? "",
      registration_number: initialData?.registration_number ?? "",
      years_of_experience: initialData?.years_of_experience ?? undefined,
      bio: initialData?.bio ?? "",
    } as Partial<ProfessionalProfileInput>,
  });

  const onSubmit = async (data: ProfessionalProfileInput) => {
    const res = await fetch("/api/professional/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: "Failed to update profile" }));
      throw new Error(err.message);
    }
  };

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
          <span className={styles.label}>Email</span>
          <input className={styles.input} type="email" {...register("email")} />
          {errors.email && <span className={styles.error}>{errors.email.message}</span>}
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Locality</span>
          <input className={styles.input} type="text" {...register("locality")} />
        </label>
      </div>
      <label className={styles.field}>
        <span className={styles.label}>Specialisation</span>
        <input className={styles.input} type="text" {...register("specialisation")} />
        {errors.specialisation && <span className={styles.error}>{errors.specialisation.message}</span>}
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Qualifications</span>
        <textarea className={styles.textarea} rows={3} {...register("qualifications")} />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Certifications</span>
        <textarea className={styles.textarea} rows={3} {...register("certifications")} />
      </label>
      <div className={styles.fieldRow}>
        <label className={styles.field}>
          <span className={styles.label}>Registration number</span>
          <input className={styles.input} type="text" {...register("registration_number")} />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>Years of experience</span>
          <input className={styles.input} type="number" min={0} max={80} {...register("years_of_experience", { valueAsNumber: true })} />
        </label>
      </div>
      <label className={styles.field}>
        <span className={styles.label}>Bio (optional)</span>
        <textarea className={styles.textarea} rows={4} {...register("bio")} />
      </label>
      <button type="submit" disabled={isSubmitting} className={styles.submitButton}>
        {isSubmitting ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}