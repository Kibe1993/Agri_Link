"use client";

import styles from "./price-type-toggle.module.css";

type PriceTypeToggleProps = {
  value: "fixed" | "quote";
  onChange: (value: "fixed" | "quote") => void;
  allowed: boolean;
};

export function PriceTypeToggle({ value, onChange, allowed }: PriceTypeToggleProps) {
  if (!allowed) return null;

  return (
    <div className={styles.container} role="group" aria-label="Price type">
      <button
        type="button"
        className={`${styles.option} ${value === "fixed" ? styles.optionActive : ""}`}
        aria-pressed={value === "fixed"}
        onClick={() => onChange("fixed")}
      >
        Fixed Price
      </button>
      <button
        type="button"
        className={`${styles.option} ${value === "quote" ? styles.optionActive : ""}`}
        aria-pressed={value === "quote"}
        onClick={() => onChange("quote")}
      >
        Request Quote
      </button>
    </div>
  );
}