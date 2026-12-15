"use client";

import type { Capability } from "@/types/auth.types";
import styles from "./onboarding-steps.module.css";

const ALL_CAPABILITY_OPTIONS: Array<{ value: Capability; label: string; description: string }> = [
  { value: "buyer", label: "Buyer", description: "Browse and buy agricultural products" },
  { value: "individual_seller", label: "Individual seller", description: "Sell produce from your farm" },
  { value: "business_seller", label: "Business seller", description: "Sell as a registered business" },
  { value: "supplier", label: "Supplier", description: "Supply agricultural inputs and equipment" },
  { value: "service_provider", label: "Service provider", description: "Offer professional services" },
  { value: "institution_representative", label: "Institution representative", description: "Represent a financial institution or cooperative" },
];

type CapabilitySelectionStepProps = {
  selected: Capability[];
  onChange: (capabilities: Capability[]) => void;
};

export function CapabilitySelectionStep({ selected, onChange }: CapabilitySelectionStepProps) {
  function toggle(capability: Capability) {
    if (selected.includes(capability)) {
      onChange(selected.filter((c) => c !== capability));
    } else {
      onChange([...selected, capability]);
    }
  }

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>I want to</legend>
      <div className={styles.checkboxGroup}>
        {ALL_CAPABILITY_OPTIONS.map((option) => (
          <label key={option.value} className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
              className={styles.checkboxInput}
            />
            <span className={styles.checkboxText}>
              <span className={styles.checkboxTitle}>{option.label}</span>
              <span className={styles.checkboxDescription}>{option.description}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}