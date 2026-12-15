"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import styles from "./service-filter-sidebar.module.css";

const PRICING_MODELS = [
  { value: "fixed_price", label: "Fixed price" },
  { value: "hourly_rate", label: "Hourly rate" },
  { value: "daily_rate", label: "Daily rate" },
  { value: "per_project", label: "Per project" },
  { value: "consultation", label: "Consultation" },
  { value: "subscription", label: "Subscription" },
  { value: "custom_quote", label: "Custom quote" },
];

export function ServiceFilterSidebar() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParam = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`/services?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <aside className={styles.sidebar}>
      <h3 className={styles.title}>Filters</h3>

      <div className={styles.section}>
        <label className={styles.label}>Pricing model</label>
        <select
          className={styles.select}
          value={searchParams.get("pricingModel") ?? ""}
          onChange={(e) => updateParam("pricingModel", e.target.value || null)}
        >
          <option value="">Any</option>
          {PRICING_MODELS.map((model) => (
            <option key={model.value} value={model.value}>
              {model.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Min price (KES)</label>
        <input
          type="number"
          className={styles.input}
          placeholder="0"
          value={searchParams.get("minPrice") ?? ""}
          onChange={(e) => updateParam("minPrice", e.target.value || null)}
        />
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Max price (KES)</label>
        <input
          type="number"
          className={styles.input}
          placeholder="Any"
          value={searchParams.get("maxPrice") ?? ""}
          onChange={(e) => updateParam("maxPrice", e.target.value || null)}
        />
      </div>
    </aside>
  );
}