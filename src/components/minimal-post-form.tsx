"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ActivityWorkflow } from "@/types/unified-profile.types";
import type { CategoryTreeNode } from "@/types/category.types";
import styles from "./minimal-post-form.module.css";

export type FormValues = {
  title: string;
  category_id: string | null;
  description: string | null;
  price: number | null;
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  location_id: string | null;
  locality: string | null;
};

const postFormSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  category_id: z.string().uuid().nullable(),
  description: z.string().max(5000).nullable(),
  price: z.number().min(0).nullable(),
  price_unit: z.string().max(50).nullable(),
  quantity_available: z.number().min(0).nullable(),
  quantity_unit: z.string().max(50).nullable(),
  location_id: z.string().uuid().nullable(),
  locality: z.string().max(200).nullable(),
});

type MinimalPostFormProps = {
  workflow: ActivityWorkflow;
  categories: CategoryTreeNode[];
  onCategoryChange: (categoryId: string | null) => void;
  onSubmit: (values: FormValues) => void;
  submitting: boolean;
  beforeSubmit?: React.ReactNode;
};

function flattenCategories(nodes: CategoryTreeNode[], depth = 0): { id: string; label: string }[] {
  return nodes.flatMap((node) => [
    { id: node.id, label: `${"— ".repeat(depth)}${node.name}` },
    ...flattenCategories(node.subcategories ?? [], depth + 1),
  ]);
}

export function MinimalPostForm({
  workflow,
  categories,
  onCategoryChange,
  onSubmit,
  submitting,
  beforeSubmit,
}: MinimalPostFormProps) {
  const requires = (field: string) => workflow.requiredFields.includes(field);
  const allows = (field: string) =>
    workflow.requiredFields.includes(field) || workflow.optionalFields.includes(field);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      title: "",
      category_id: null,
      description: null,
      price: null,
      price_unit: null,
      quantity_available: null,
      quantity_unit: null,
      location_id: null,
      locality: null,
    },
  });

  const flatCategories = flattenCategories(categories);

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="title">Title{requires("title") && " *"}</label>
        <input id="title" className={styles.input} type="text" {...register("title")} />
        {errors.title && <span className={styles.error}>{errors.title.message}</span>}
      </div>

      {allows("category_id") && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="category_id">
            Category{requires("category_id") && " *"}
          </label>
          <select
            id="category_id"
            className={styles.select}
            defaultValue=""
            {...register("category_id", {
              setValueAs: (value) => (value === "" ? null : value),
              onChange: (event) => onCategoryChange(event.target.value || null),
            })}
          >
            <option value="">Select a category</option>
            {flatCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
          {errors.category_id && <span className={styles.error}>{errors.category_id.message}</span>}
        </div>
      )}

      {allows("description") && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="description">
            Description{requires("description") && " *"}
          </label>
          <textarea id="description" className={styles.textarea} rows={4} {...register("description")} />
          {errors.description && <span className={styles.error}>{errors.description.message}</span>}
        </div>
      )}

      {allows("price") && (
        <div className={styles.fieldRow}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="price">
              Price (KES){requires("price") && " *"}
            </label>
            <input
              id="price"
              className={styles.input}
              type="number"
              step="0.01"
              min="0"
              {...register("price", { setValueAs: (v) => (v === "" ? null : Number(v)) })}
            />
            {errors.price && <span className={styles.error}>{errors.price.message}</span>}
          </div>
          {allows("price_unit") && (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="price_unit">Price unit</label>
              <input id="price_unit" className={styles.input} type="text" placeholder="e.g. per kg" {...register("price_unit")} />
            </div>
          )}
        </div>
      )}

      {allows("quantity_available") && (
        <div className={styles.fieldRow}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="quantity_available">Quantity available</label>
            <input
              id="quantity_available"
              className={styles.input}
              type="number"
              min="0"
              {...register("quantity_available", { setValueAs: (v) => (v === "" ? null : Number(v)) })}
            />
          </div>
          {allows("quantity_unit") && (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="quantity_unit">Quantity unit</label>
              <input id="quantity_unit" className={styles.input} type="text" placeholder="e.g. kg, bags" {...register("quantity_unit")} />
            </div>
          )}
        </div>
      )}

      {allows("location_id") && (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="locality">Location{requires("location_id") && " *"}</label>
          <input id="locality" className={styles.input} type="text" placeholder="e.g. Nakuru, Kenya" {...register("locality")} />
        </div>
      )}

      {beforeSubmit}

      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? "Creating..." : "Create post"}
      </button>
    </form>
  );
}