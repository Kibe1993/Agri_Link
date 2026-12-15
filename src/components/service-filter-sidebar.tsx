"use client";

import { useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import { BottomSheet } from "./ui/bottom-sheet";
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
  const [mobileOpen, setMobileOpen] = useState(false);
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

  const activeCount = ["pricingModel", "minPrice", "maxPrice"].filter(
    (k) => searchParams.get(k),
  ).length;

  const filterPanel = (
    <>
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
    </>
  );

  return (
    <>
      <button
        type="button"
        className={styles.mobileToggle}
        onClick={() => setMobileOpen(true)}
        aria-label="Open filters"
      >
        <SlidersHorizontal className={styles.toggleIcon} aria-hidden="true" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className={styles.badge} aria-label={`${activeCount} active filters`}>
            {activeCount}
          </span>
        )}
      </button>

      <BottomSheet open={mobileOpen} onClose={() => setMobileOpen(false)} title="Filters">
        <div className={styles.sheetContent}>
          {filterPanel}
        </div>
      </BottomSheet>

      <aside className={styles.sidebar}>
        <h3 className={styles.title}>Filters</h3>
        {filterPanel}
      </aside>
    </>
  );
}