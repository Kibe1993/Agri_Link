"use client";

import type { CategoryAttribute } from "@/types/category.types";
import styles from "./category-attribute-form.module.css";

type Props = {
  attributes: CategoryAttribute[];
  values: Record<string, unknown>;
  onChange: (values: Record<string, unknown>) => void;
};

export function CategoryAttributeForm({ attributes, values, onChange }: Props) {
  function updateValue(key: string, value: unknown) {
    onChange({ ...values, [key]: value });
  }

  return (
    <div className={styles.container}>
      {attributes.map((attr) => (
        <label key={attr.id} className={styles.field}>
          <span className={styles.label}>
            {attr.attribute_name}
            {attr.is_required && <span className={styles.required}> *</span>}
          </span>
          {renderInput(attr, values[attr.attribute_key], (v) => updateValue(attr.attribute_key, v))}
        </label>
      ))}
    </div>
  );
}

function renderInput(
  attr: CategoryAttribute,
  value: unknown,
  onChange: (value: unknown) => void,
) {
  switch (attr.data_type) {
    case "text":
      return (
        <input
          className={styles.input}
          type="text"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "number":
      return (
        <input
          className={styles.input}
          type="number"
          step="0.01"
          value={(value as number | undefined) ?? ""}
          onChange={(e) => onChange(e.target.value === "" ? null : parseFloat(e.target.value))}
        />
      );
    case "boolean":
      return (
        <input
          type="checkbox"
          checked={(value as boolean | undefined) ?? false}
          onChange={(e) => onChange(e.target.checked)}
          className={styles.checkbox}
        />
      );
    case "select":
      return (
        <select
          className={styles.select}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="" disabled>Select…</option>
          {attr.options?.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
  }
}