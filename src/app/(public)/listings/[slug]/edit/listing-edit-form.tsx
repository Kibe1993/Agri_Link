"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiClient } from "@/lib/axios-client";
import type { Listing, ListingCondition } from "@/types/listing.types";
import styles from "./listing-edit-form.module.css";

const editFormSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(200),
  description: z.string().max(5000).optional().nullable(),
  price: z.number().positive("Price must be positive").max(10_000_000),
  price_unit: z.string().max(50).optional().nullable(),
  quantity_available: z.number().nonnegative().optional().nullable(),
  quantity_unit: z.string().max(50).optional().nullable(),
  condition: z.enum(["new", "used", "refurbished", "not_applicable"]),
});

type EditFormValues = z.infer<typeof editFormSchema>;

const CONDITION_OPTIONS: Array<{ value: ListingCondition; label: string }> = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "Not applicable" },
];

const FULL_EDIT_STATUSES = new Set(["draft", "corrections_requested", "awaiting_payment"]);
const LIMITED_EDIT_STATUSES = new Set(["active", "paused"]);

function getEditableFields(status: string): Set<string> | null {
  if (FULL_EDIT_STATUSES.has(status)) {
    return new Set(["title", "description", "price", "price_unit", "quantity_available", "quantity_unit", "condition"]);
  }
  if (LIMITED_EDIT_STATUSES.has(status)) {
    return new Set(["description", "price", "quantity_available", "quantity_unit"]);
  }
  return null;
}

type ListingEditFormProps = {
  listing: Listing;
  editable?: boolean;
};

export function ListingEditForm({ listing, editable = true }: ListingEditFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const listingStatus = listing.status ?? "draft";
  const allowedFields = getEditableFields(listingStatus);
  const isFieldEditable = (field: string): boolean => {
    if (!editable) return false;
    if (allowedFields === null) return false;
    return allowedFields.has(field);
  };
  const isLimitedEdit = LIMITED_EDIT_STATUSES.has(listingStatus);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editFormSchema),
    defaultValues: {
      title: listing.title,
      description: listing.description ?? "",
      price: listing.price ?? 0,
      price_unit: listing.price_unit ?? "",
      quantity_available: listing.quantity_available ?? null,
      quantity_unit: listing.quantity_unit ?? "",
      condition: listing.condition,
    },
  });

  const onSubmit = async (values: EditFormValues) => {
    setSubmitError(null);

    const patch: Record<string, unknown> = {};
    if (allowedFields) {
      for (const field of allowedFields) {
        if (field in values && values[field as keyof EditFormValues] !== undefined) {
          patch[field] = values[field as keyof EditFormValues];
        }
      }
    }

    try {
      await apiClient.patch(`/listings/${listing.id}`, patch);
      router.push(`/listings/${listing.slug}`);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update listing";
      setSubmitError(message);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)}>
      {isLimitedEdit && (
        <p className={styles.notice}>
          This listing is published. Only price, description, and quantity can be edited.
          To change images or other details, delete and recreate the listing.
        </p>
      )}
      {submitError && <p className={styles.error}>{submitError}</p>}

      <div className={styles.field}>
        <label htmlFor="title" className={styles.label}>Title</label>
        <input
          id="title"
          type="text"
          className={styles.input}
          disabled={!isFieldEditable("title")}
          {...register("title")}
        />
        {errors.title && <span className={styles.fieldError}>{errors.title.message}</span>}
      </div>

      <div className={styles.field}>
        <label htmlFor="description" className={styles.label}>Description</label>
        <textarea
          id="description"
          rows={5}
          className={styles.textarea}
          disabled={!isFieldEditable("description")}
          {...register("description")}
        />
        {errors.description && <span className={styles.fieldError}>{errors.description.message}</span>}
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="price" className={styles.label}>Price (KES)</label>
          <input
            id="price"
            type="number"
            step="0.01"
            className={styles.input}
            disabled={!isFieldEditable("price")}
            {...register("price", { valueAsNumber: true })}
          />
          {errors.price && <span className={styles.fieldError}>{errors.price.message}</span>}
        </div>

        <div className={styles.field}>
          <label htmlFor="price_unit" className={styles.label}>Price unit</label>
          <input
            id="price_unit"
            type="text"
            className={styles.input}
            disabled={!isFieldEditable("price_unit")}
            {...register("price_unit")}
          />
        </div>
      </div>

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="quantity_available" className={styles.label}>Quantity available</label>
          <input
            id="quantity_available"
            type="number"
            step="1"
            className={styles.input}
            disabled={!isFieldEditable("quantity_available")}
            {...register("quantity_available", {
              setValueAs: (v) => (v === "" || v === null ? null : Number(v)),
            })}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="quantity_unit" className={styles.label}>Quantity unit</label>
          <input
            id="quantity_unit"
            type="text"
            className={styles.input}
            disabled={!isFieldEditable("quantity_unit")}
            {...register("quantity_unit")}
          />
        </div>
      </div>

      <div className={styles.field}>
        <label htmlFor="condition" className={styles.label}>Condition</label>
        <select
          id="condition"
          className={styles.select}
          disabled={!isFieldEditable("condition")}
          {...register("condition")}
        >
          {CONDITION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.cancelBtn}
          onClick={() => router.push(`/listings/${listing.slug}`)}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button type="submit" className={styles.submitBtn} disabled={isSubmitting || !editable}>
          {isSubmitting ? "Saving…" : editable ? "Save changes" : "Read only"}
        </button>
      </div>
    </form>
  );
}