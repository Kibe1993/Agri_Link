"use client";

import { useState } from "react";
import styles from "./custom-category-input.module.css";

type CustomCategoryInputProps = {
  value: string | null;
  onChange: (value: string | null) => void;
  existingCategoryNames: string[];
};

export function CustomCategoryInput({
  value,
  onChange,
  existingCategoryNames,
}: CustomCategoryInputProps) {
  const [warning, setWarning] = useState<string | null>(null);

  const lowerNames = existingCategoryNames.map((n) => n.toLowerCase());

  function handleBlur(e: React.FocusEvent<HTMLInputElement>) {
    const trimmed = e.target.value.trim();
    if (trimmed === "") {
      setWarning(null);
      onChange(null);
      return;
    }
    if (lowerNames.includes(trimmed.toLowerCase())) {
      setWarning("That category already exists — select it from the list.");
      onChange(null);
      return;
    }
    setWarning(null);
    onChange(trimmed);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (warning) setWarning(null);
    if (e.target.value === "") {
      onChange(null);
    }
  }

  return (
    <div className={styles.container}>
      <label className={styles.label} htmlFor="custom_category">
        None of these? Type your own category
      </label>
      <input
        id="custom_category"
        type="text"
        maxLength={100}
        className={styles.input}
        defaultValue={value ?? ""}
        onBlur={handleBlur}
        onChange={handleChange}
        placeholder="e.g. Beekeeping Equipment"
      />
      {warning && <span className={styles.warning}>{warning}</span>}
    </div>
  );
}