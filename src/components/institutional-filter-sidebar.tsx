"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import styles from "./institutional-filter-sidebar.module.css";

const INSTITUTION_TYPES = [
  { value: "sacco", label: "SACCO" },
  { value: "bank", label: "Bank" },
  { value: "microfinance", label: "Microfinance" },
  { value: "insurance", label: "Insurance" },
  { value: "cooperative", label: "Cooperative" },
  { value: "development_organisation", label: "Development Organisation" },
  { value: "programme", label: "Programme" },
];

const OFFERING_TYPES = [
  { value: "loan", label: "Loan" },
  { value: "financing_programme", label: "Financing Programme" },
  { value: "savings_product", label: "Savings Product" },
  { value: "insurance_product", label: "Insurance Product" },
  { value: "cooperative_programme", label: "Cooperative Programme" },
  { value: "grant_initiative", label: "Grant Initiative" },
];

export function InstitutionalFilterSidebar() {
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
      router.push(`/finance?${params.toString()}`);
    },
    [router, searchParams],
  );

  return (
    <aside className={styles.sidebar}>
      <h3 className={styles.title}>Filters</h3>

      <div className={styles.section}>
        <label className={styles.label}>Institution type</label>
        <select
          className={styles.select}
          value={searchParams.get("institutionType") ?? ""}
          onChange={(e) => updateParam("institutionType", e.target.value || null)}
        >
          <option value="">Any</option>
          {INSTITUTION_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Product type</label>
        <select
          className={styles.select}
          value={searchParams.get("offeringType") ?? ""}
          onChange={(e) => updateParam("offeringType", e.target.value || null)}
        >
          <option value="">Any</option>
          {OFFERING_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Min loan amount (KES)</label>
        <input
          type="number"
          className={styles.input}
          placeholder="0"
          value={searchParams.get("minLoanAmount") ?? ""}
          onChange={(e) => updateParam("minLoanAmount", e.target.value || null)}
        />
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Max loan amount (KES)</label>
        <input
          type="number"
          className={styles.input}
          placeholder="Any"
          value={searchParams.get("maxLoanAmount") ?? ""}
          onChange={(e) => updateParam("maxLoanAmount", e.target.value || null)}
        />
      </div>
    </aside>
  );
}