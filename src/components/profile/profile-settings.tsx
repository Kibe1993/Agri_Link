"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSettingsSchema, type ProfileSettingsInput } from "@/schemas/unified-profile.schema";
import type { Profile } from "@/types/auth.types";
import type { ActivityLabel } from "@/types/unified-profile.types";
import { ActivityMultiSelect } from "@/components/activity-multi-select";
import styles from "./profile-settings.module.css";

export function ProfileSettings({ profile }: { profile: Profile }) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState(false);
  const [activities, setActivities] = useState<ActivityLabel[]>([]);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ProfileSettingsInput>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      full_name: profile.full_name ?? undefined,
      username: profile.username ?? undefined,
      profile_description: profile.profile_description ?? null,
      phone_number: profile.phone_number ?? null,
      email: profile.email ?? null,
      locality: profile.locality ?? null,
      county_id: profile.county_id ?? null,
    },
  });

  async function onSubmit(values: ProfileSettingsInput) {
    setSubmitError(null);
    setSubmitOk(false);
    try {
      const response = await fetch(`/api/profile/${profile.username}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, activities: activities.length > 0 ? activities : undefined }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update settings");
      }
      setSubmitOk(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Settings</h1>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="full_name">Full name</label>
          <input id="full_name" className={styles.input} type="text" {...register("full_name")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="username">Username</label>
          <input id="username" className={styles.input} type="text" {...register("username")} />
          {errors.username && <span className={styles.error}>{errors.username.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="profile_description">About you</label>
          <textarea id="profile_description" className={styles.textarea} rows={4} {...register("profile_description")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="phone_number">Phone</label>
          <input id="phone_number" className={styles.input} type="tel" {...register("phone_number")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="email">Email</label>
          <input id="email" className={styles.input} type="email" {...register("email")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="locality">Locality</label>
          <input id="locality" className={styles.input} type="text" {...register("locality")} />
        </div>
        <ActivityMultiSelect value={activities} onChange={setActivities} optional />
        {submitError && <div className={styles.errorBanner}>{submitError}</div>}
        {submitOk && <div className={styles.successBanner}>Settings saved.</div>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save changes"}
        </button>
      </form>
    </div>
  );
}