"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import styles from "./buyer-request-form.module.css";

type Props = {
  categories: CategoryTreeNode[];
  counties: County[];
};

const formSchema = z.object({
  category_id: z.string().min(1, "Category is required"),
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().max(5000).optional(),
  quantity: z.string().optional(),
  quantity_unit: z.string().max(50).optional(),
  minimum_budget: z.string().optional(),
  maximum_budget: z.string().optional(),
  county_id: z.string().optional(),
  locality: z.string().max(100).optional(),
  expires_at: z.string().min(1, "Expiry is required"),
}).refine(
  (data) => {
    const min = data.minimum_budget ? Number(data.minimum_budget) : null;
    const max = data.maximum_budget ? Number(data.maximum_budget) : null;
    if (min !== null && max !== null) return min <= max;
    return true;
  },
  { message: "Minimum budget cannot exceed maximum budget", path: ["maximum_budget"] },
).refine(
  (data) => new Date(data.expires_at).getTime() > Date.now(),
  { message: "Expiry must be in the future", path: ["expires_at"] },
);

type FormValues = z.infer<typeof formSchema>;

const defaultExpiry = () => {
  const date = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 16);
};

export function BuyerRequestForm({ categories, counties }: Props) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      category_id: "",
      title: "",
      description: "",
      quantity: "",
      quantity_unit: "",
      minimum_budget: "",
      maximum_budget: "",
      county_id: "",
      locality: "",
      expires_at: defaultExpiry(),
    },
  });

  async function onSubmit(values: FormValues) {
    setSubmitError(null);
    const payload = {
      category_id: values.category_id,
      title: values.title,
      description: values.description || null,
      quantity: values.quantity ? Number(values.quantity) : null,
      quantity_unit: values.quantity_unit || null,
      minimum_budget: values.minimum_budget ? Number(values.minimum_budget) : null,
      maximum_budget: values.maximum_budget ? Number(values.maximum_budget) : null,
      county_id: values.county_id || null,
      locality: values.locality || null,
      expires_at: new Date(values.expires_at).toISOString(),
    };

    const response = await fetch("/api/buyer-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as { error?: string };
      setSubmitError(body.error ?? "Failed to create request");
      return;
    }

    router.refresh();
  }

  const fieldError = (field: keyof FormValues) =>
    errors[field] ? <span className={styles.error}>{errors[field]?.message}</span> : null;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      {submitError && <div className={styles.alert}>{submitError}</div>}

      <div className={styles.field}>
        <label htmlFor="category_id" className={styles.label}>Category *</label>
        <select id="category_id" {...register("category_id")} className={styles.input}>
          <option value="">Select a category</option>
          {categories.map((category) => (
            <optgroup key={category.id} label={category.name}>
              <option value={category.id}>{category.name}</option>
              {category.subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>{category.name} — {sub.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        {fieldError("category_id")}
      </div>

      <div className={styles.field}>
        <label htmlFor="title" className={styles.label}>Request title *</label>
        <input id="title" type="text" {...register("title")} className={styles.input} />
        {fieldError("title")}
      </div>

      <div className={styles.field}>
        <label htmlFor="description" className={styles.label}>Description</label>
        <textarea id="description" rows={4} {...register("description")} className={styles.input} />
        {fieldError("description")}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="quantity" className={styles.label}>Quantity</label>
          <input id="quantity" type="number" min="0" step="any" {...register("quantity")} className={styles.input} />
          {fieldError("quantity")}
        </div>
        <div className={styles.field}>
          <label htmlFor="quantity_unit" className={styles.label}>Unit</label>
          <input id="quantity_unit" type="text" placeholder="bags, kg, trays" {...register("quantity_unit")} className={styles.input} />
          {fieldError("quantity_unit")}
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="minimum_budget" className={styles.label}>Minimum budget (KES)</label>
          <input id="minimum_budget" type="number" min="0" step="any" {...register("minimum_budget")} className={styles.input} />
          {fieldError("minimum_budget")}
        </div>
        <div className={styles.field}>
          <label htmlFor="maximum_budget" className={styles.label}>Maximum budget (KES)</label>
          <input id="maximum_budget" type="number" min="0" step="any" {...register("maximum_budget")} className={styles.input} />
          {fieldError("maximum_budget")}
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="county_id" className={styles.label}>County</label>
          <select id="county_id" {...register("county_id")} className={styles.input}>
            <option value="">Any county</option>
            {counties.map((county) => (
              <option key={county.id} value={county.id}>{county.name}</option>
            ))}
          </select>
          {fieldError("county_id")}
        </div>
        <div className={styles.field}>
          <label htmlFor="locality" className={styles.label}>Locality</label>
          <input id="locality" type="text" {...register("locality")} className={styles.input} />
          {fieldError("locality")}
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="expires_at" className={styles.label}>Expires *</label>
        <input id="expires_at" type="datetime-local" {...register("expires_at")} className={styles.input} />
        {fieldError("expires_at")}
      </div>

      <button type="submit" disabled={isSubmitting} className={styles.submit}>
        {isSubmitting ? "Posting…" : "Post request"}
      </button>
    </form>
  );
}