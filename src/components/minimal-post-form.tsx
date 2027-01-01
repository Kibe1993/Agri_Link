"use client";

import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState, useEffect } from "react";
import type { ActivityWorkflow } from "@/types/unified-profile.types";
import type { CategoryTreeNode, CategoryType } from "@/types/category.types";
import { PriceTypeToggle } from "@/components/price-type-toggle";
import { CustomCategoryInput } from "@/components/custom-category-input";
import { CategoryTailoredFields, CATEGORY_TYPE_PRICE_UNITS } from "@/components/category-tailored-fields";
import { resolveCategoryType } from "@/lib/category-type-resolver";
import type { PostingActivity } from "@/types/unified-profile.types";
import styles from "./minimal-post-form.module.css";

export type FormValues = {
  title: string;
  category_id: string | null;
  custom_category: string | null;
  description: string | null;
  price: number | null;
  price_type: "fixed" | "quote";
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  location_id: string | null;
  locality: string | null;
  attributes: Record<string, unknown>;
};

const optionalUuid = z.preprocess(
  (v) => (v === "" ? null : v),
  z.string().uuid().nullable(),
);

const postFormSchema = z
  .object({
    title: z.string().min(3, "Title must be at least 3 characters").max(200),
    category_id: optionalUuid,
    custom_category: z.string().max(100).nullable(),
    description: z.string().max(5000).nullable(),
    price: z.number().min(0).nullable(),
    price_type: z.enum(["fixed", "quote"]),
    price_unit: z.string().max(50).nullable(),
    quantity_available: z.number().min(0).nullable(),
    quantity_unit: z.string().max(50).nullable(),
    location_id: optionalUuid,
    locality: optionalUuid,
    attributes: z.record(z.string(), z.unknown()),
  })
  .superRefine((data, ctx) => {
    // price/quote gate: fixed ⇒ positive price
    if (
      data.price_type === "fixed" &&
      (data.price === null || data.price === undefined || data.price <= 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["price"],
        message: "Price must be a positive number when price type is fixed",
      });
    }
    // category mutual-exclusivity: at least one must be present
    const hasCategoryId = data.category_id !== null && data.category_id !== "";
    const hasCustomCategory = data.custom_category !== null && data.custom_category !== "";
    if (hasCategoryId && hasCustomCategory) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["custom_category"],
        message: "Provide either a predefined category or a custom category, not both",
      });
    }
    if (!hasCategoryId && !hasCustomCategory) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["category_id"],
        message: "Select a category or type a custom one",
      });
    }
  });

type MinimalPostFormProps = {
  workflow: ActivityWorkflow;
  categories: CategoryTreeNode[];
  activity: PostingActivity;
  onCategoryChange: (categoryId: string | null) => void;
  onSubmit: (values: FormValues) => void;
  submitting: boolean;
  beforeSubmit?: React.ReactNode;
};

export function MinimalPostForm({
  workflow,
  categories,
  activity,
  onCategoryChange,
  onSubmit,
  submitting,
  beforeSubmit,
}: MinimalPostFormProps) {
  const requires = (field: string) => workflow.requiredFields.includes(field);
  const allows = (field: string) =>
    workflow.requiredFields.includes(field) || workflow.optionalFields.includes(field);

  const [counties, setCounties] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    fetch("/api/counties")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const list = data?.counties ?? data ?? [];
        if (Array.isArray(list)) setCounties(list);
      })
      .catch(() => {});
  }, []);

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm<FormValues>({
    resolver: zodResolver(postFormSchema) as unknown as Resolver<FormValues>,
    defaultValues: {
      title: "",
      category_id: null,
      custom_category: null,
      description: null,
      price: null,
      price_type: "fixed",
      price_unit: null,
      quantity_available: null,
      quantity_unit: null,
      location_id: null,
      locality: null,
      attributes: {},
    },
  });

  const watchedPriceType = watch("price_type");
  const watchedCategoryId = watch("category_id");
  const watchedCustomAttributes = watch("attributes") ?? {};

  // Derive category type for tailored fields
  const selectedCategory = categories.find((c) => c.id === watchedCategoryId) ?? null;
  const resolvedCategoryType: CategoryType = selectedCategory
    ? selectedCategory.category_type
    : resolveCategoryType(null, activity);

  // Flatten category names for exact-match check
  const allCategoryNames: string[] = [];
  for (const node of categories) {
    allCategoryNames.push(node.name);
    for (const sub of node.subcategories ?? []) {
      allCategoryNames.push(sub.name);
    }
  }

  const priceUnits = CATEGORY_TYPE_PRICE_UNITS[resolvedCategoryType] ?? [];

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
              onChange: (event) => {
                onCategoryChange(event.target.value || null);
                setValue("custom_category", null);
              },
            })}
          >
            <option value="">Select a category</option>
            {categories.map((node) =>
              node.subcategories && node.subcategories.length > 0 ? (
                <optgroup key={node.id} label={node.name}>
                  {node.subcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>{sub.name}</option>
                  ))}
                </optgroup>
              ) : (
                <option key={node.id} value={node.id}>{node.name}</option>
              ),
            )}
          </select>
          {errors.category_id && <span className={styles.error}>{errors.category_id.message}</span>}

          <CustomCategoryInput
            value={watch("custom_category")}
            onChange={(v) => {
              setValue("custom_category", v);
              if (v) {
                setValue("category_id", null);
                onCategoryChange(null);
              }
            }}
            existingCategoryNames={allCategoryNames}
          />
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
        <>
          <PriceTypeToggle
            value={watchedPriceType}
            onChange={(v) => {
              setValue("price_type", v);
              if (v === "quote") setValue("price", null);
            }}
            allowed={workflow.allowsQuote}
          />
          {watchedPriceType === "quote" ? (
            <div className={styles.field}>
              <p className={styles.hint}>Buyers will contact you for a price.</p>
            </div>
          ) : (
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
                  {priceUnits.length > 0 ? (
                    <select
                      id="price_unit"
                      className={styles.select}
                      defaultValue=""
                      {...register("price_unit")}
                    >
                      <option value="">Select unit</option>
                      {priceUnits.map((unit) => (
                        <option key={unit} value={unit}>{unit}</option>
                      ))}
                    </select>
                  ) : (
                    <input id="price_unit" className={styles.input} type="text" placeholder="e.g. per kg" {...register("price_unit")} />
                  )}
                </div>
              )}
            </div>
          )}
        </>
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
          <label className={styles.label} htmlFor="location_id">County{requires("location_id") && " *"}</label>
          <select
            id="location_id"
            className={styles.input}
            {...register("location_id")}
            defaultValue=""
          >
            <option value="" disabled>Select county</option>
            {counties.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {errors.location_id && <span className={styles.error}>{errors.location_id.message}</span>}
        </div>
      )}

      <CategoryTailoredFields
        categoryType={resolvedCategoryType}
        values={watchedCustomAttributes}
        onChange={(attrs) => setValue("attributes", attrs)}
        workflow={workflow}
      />

      {beforeSubmit}

      <button type="submit" className={styles.submit} disabled={submitting}>
        {submitting ? "Creating..." : "Create post"}
      </button>
    </form>
  );
}