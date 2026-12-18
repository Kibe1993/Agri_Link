"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createServiceOfferingSchema } from "@/schemas/service-offering.schema";
import styles from "./page.module.css";

export default function CreateServicePage() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [counties, setCounties] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    async function fetchOptions() {
      const [catRes, countyRes] = await Promise.all([
        fetch("/api/categories").then((r) => r.json().catch(() => ({ categories: [] }))),
        fetch("/api/counties").then((r) => r.json().catch(() => ({ counties: [] }))),
      ]);
      setCategories(catRes.categories ?? []);
      setCounties(countyRes.counties ?? []);
    }
    fetchOptions();
  }, []);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(createServiceOfferingSchema),
    defaultValues: {
      pricing_model: "fixed_price",
      coverage_areas: [],
      availability: {},
      attributes: {},
      contact_preferences: { telephone: true, whatsapp: false },
    },
  });

  async function onSubmit(values: Record<string, unknown>) {
    setSubmitError(null);
    try {
      const response = await fetch("/api/service-offerings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create service");
      }
      router.push("/dashboard/professional/services");
      router.refresh();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Something went wrong");
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Create service offering</h1>
      <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="title">Title</label>
          <input id="title" className={styles.input} type="text" {...register("title")} />
          {errors.title && <span className={styles.error}>{errors.title.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="category_id">Category</label>
          <select id="category_id" className={styles.input} {...register("category_id")}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {errors.category_id && <span className={styles.error}>{errors.category_id.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="description">Description</label>
          <textarea id="description" className={styles.textarea} rows={4} {...register("description")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="pricing_model">Pricing model</label>
          <select id="pricing_model" className={styles.input} {...register("pricing_model")}>
            <option value="fixed_price">Fixed price</option>
            <option value="starting_price">Starting price</option>
            <option value="hourly_rate">Hourly rate</option>
            <option value="per_acre_rate">Per acre rate</option>
            <option value="per_animal_rate">Per animal rate</option>
            <option value="consultation_fee">Consultation fee</option>
            <option value="quote_required">Quote required</option>
          </select>
          {errors.pricing_model && <span className={styles.error}>{errors.pricing_model.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="price">Price</label>
          <input id="price" className={styles.input} type="number" step="0.01" {...register("price", { valueAsNumber: true })} />
          {errors.price && <span className={styles.error}>{errors.price.message}</span>}
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="price_unit">Price unit</label>
          <input id="price_unit" className={styles.input} type="text" {...register("price_unit")} />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="location_id">Location (county)</label>
          <select id="location_id" className={styles.input} {...register("location_id")}>
            <option value="">Select county</option>
            {counties.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {submitError && <div className={styles.errorBanner}>{submitError}</div>}
        <button type="submit" className={styles.submit} disabled={isSubmitting}>
          {isSubmitting ? "Creating..." : "Create service"}
        </button>
      </form>
    </div>
  );
}