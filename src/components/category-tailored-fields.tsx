"use client";

import styles from "./category-tailored-fields.module.css";
import type { CategoryType } from "@/types/category.types";
import type { ActivityWorkflow } from "@/types/unified-profile.types";

type TailoredFieldConfig = {
  key: string;
  label: string;
  type: "text" | "number" | "select" | "boolean";
  placeholder?: string;
  options?: string[];
  unit?: string;
};

export const CATEGORY_TYPE_FIELDS: Record<CategoryType, TailoredFieldConfig[]> = {
  produce: [
    { key: "harvest_date", label: "Harvest Date", type: "text", placeholder: "e.g. Dec 2026" },
    { key: "organic_certification", label: "Organic Certified", type: "boolean" },
    { key: "grade", label: "Grade", type: "select", options: ["A", "B", "C", "Not graded"] },
  ],
  livestock: [
    { key: "breed", label: "Breed", type: "text", placeholder: "e.g. Friesian" },
    { key: "age", label: "Age", type: "text", placeholder: "e.g. 2 years" },
    { key: "weight", label: "Weight (kg)", type: "number", placeholder: "e.g. 450" },
    { key: "health_status", label: "Health Status", type: "select", options: ["Healthy", "Vaccinated", "Treated", "Under observation"] },
  ],
  services: [
    { key: "service_area", label: "Service Area", type: "text", placeholder: "e.g. Kiambu County" },
    { key: "availability_schedule", label: "Availability", type: "text", placeholder: "e.g. Mon-Fri, 8am-5pm" },
    { key: "pricing_model", label: "Pricing Model", type: "select", options: ["Per hour", "Per day", "Per job", "Per acre", "Fixed"] },
  ],
  equipment: [
    { key: "brand", label: "Brand", type: "text", placeholder: "e.g. John Deere" },
    { key: "model_year", label: "Model Year", type: "number", placeholder: "e.g. 2020" },
    { key: "warranty", label: "Warranty", type: "text", placeholder: "e.g. 6 months" },
  ],
  inputs: [
    { key: "packaging", label: "Packaging", type: "select", options: ["Bag", "Drum", "Carton", "Loose", "Other"] },
    { key: "grade", label: "Grade", type: "select", options: ["Standard", "Premium", "Certified", "Other"] },
    { key: "certification", label: "Certification", type: "text", placeholder: "e.g. KEBS" },
    { key: "brand", label: "Brand", type: "text", placeholder: "e.g. OCP" },
  ],
  institutional: [
    { key: "offering_type", label: "Offering Type", type: "select", options: ["Loan", "Insurance", "Savings", "Grant", "Other"] },
    { key: "amount_range", label: "Amount Range", type: "text", placeholder: "e.g. 10,000 - 500,000 KES" },
    { key: "interest_rate", label: "Interest Rate", type: "text", placeholder: "e.g. 12% p.a." },
    { key: "term", label: "Term", type: "text", placeholder: "e.g. 12 months" },
    { key: "application_method", label: "Application Method", type: "select", options: ["Online", "In-person", "Phone", "Other"] },
  ],
};

export const CATEGORY_TYPE_PRICE_UNITS: Record<CategoryType, string[]> = {
  produce: ["per kg", "per bag", "per crate", "per litre", "per piece", "per dozen", "per tonne", "per bunch"],
  livestock: ["per head", "per animal", "per kg"],
  services: ["per hour", "per day", "per job", "per acre", "fixed"],
  equipment: ["per piece", "fixed"],
  inputs: ["per bag", "per kg", "per litre", "per piece"],
  institutional: [],
};

type CategoryTailoredFieldsProps = {
  categoryType: CategoryType;
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
  workflow: ActivityWorkflow;
};

export function CategoryTailoredFields({
  categoryType,
  values,
  onChange,
  workflow,
}: CategoryTailoredFieldsProps) {
  const fields = CATEGORY_TYPE_FIELDS[categoryType] ?? [];
  const allowedFields = new Set([...workflow.requiredFields, ...workflow.optionalFields, "attributes"]);

  const visibleFields = fields.filter((f) => allowedFields.has(f.key) || allowedFields.has("attributes"));

  if (visibleFields.length === 0) return null;

  function updateField(key: string, value: unknown) {
    onChange({ ...values, [key]: value });
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Details</h3>
      {visibleFields.map((field) => (
        <div key={field.key} className={styles.field}>
          <label className={styles.label} htmlFor={`attr-${field.key}`}>
            {field.label}
          </label>
          {field.type === "select" && field.options ? (
            <select
              id={`attr-${field.key}`}
              className={styles.input}
              value={(values[field.key] as string) ?? ""}
              onChange={(e) => updateField(field.key, e.target.value || null)}
            >
              <option value="">Select...</option>
              {field.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : field.type === "boolean" ? (
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={Boolean(values[field.key])}
                onChange={(e) => updateField(field.key, e.target.checked)}
              />
              <span>Yes</span>
            </label>
          ) : (
            <input
              id={`attr-${field.key}`}
              type={field.type === "number" ? "number" : "text"}
              className={styles.input}
              placeholder={field.placeholder ?? ""}
              value={(values[field.key] as string | number) ?? ""}
              onChange={(e) => {
                const val = field.type === "number" ? (e.target.value === "" ? null : Number(e.target.value)) : e.target.value;
                updateField(field.key, val);
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}