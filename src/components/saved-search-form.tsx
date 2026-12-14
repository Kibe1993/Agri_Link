"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { SavedSearchCriteria } from "@/types/saved-search.types";
import styles from "./saved-search-form.module.css";

const formSchema = z.object({
  name: z.string().min(1).max(100),
  alert_frequency: z.enum(["instant", "daily", "weekly", "disabled"]),
});

type FormValues = z.infer<typeof formSchema>;

type SavedSearchFormProps = {
  initialCriteria?: Partial<SavedSearchCriteria>;
};

export function SavedSearchForm({ initialCriteria }: SavedSearchFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      alert_frequency: "instant",
    },
  });

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/saved-searches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name,
          search_criteria: initialCriteria ?? {},
          alert_frequency: values.alert_frequency,
        }),
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body?.error?.message ?? "Failed to save search");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save search");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="name">
          Search name
        </label>
        <input
          id="name"
          className={styles.input}
          placeholder="e.g. Piglets aged 2-3 months within 25 km"
          {...register("name")}
        />
        {errors.name && <span className={styles.error}>{errors.name.message}</span>}
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="alert_frequency">
          Alert frequency
        </label>
        <select id="alert_frequency" className={styles.select} {...register("alert_frequency")}>
          <option value="instant">Instant</option>
          <option value="daily">Daily digest</option>
          <option value="weekly">Weekly digest</option>
          <option value="disabled">No alerts</option>
        </select>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? "Saving..." : "Save search"}
      </button>
    </form>
  );
}