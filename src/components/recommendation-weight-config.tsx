"use client";

import { useState, useEffect } from "react";
import type { RecommendationWeights, RecommendationWeightKey } from "@/types/recommendation.types";
import styles from "./recommendation-weight-config.module.css";

const WEIGHT_KEYS: { key: RecommendationWeightKey; label: string }[] = [
  { key: "category_match", label: "Category match" },
  { key: "geographic_relevance", label: "Geographic relevance" },
  { key: "attribute_compatibility", label: "Attribute compatibility" },
  { key: "price_compatibility", label: "Price compatibility" },
  { key: "listing_freshness", label: "Listing freshness" },
  { key: "seller_reliability", label: "Seller reliability" },
];

type Props = {
  initialWeights: RecommendationWeights;
};

export function RecommendationWeightConfig({ initialWeights }: Props) {
  const [weights, setWeights] = useState<RecommendationWeights>(initialWeights);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(false);
  }, [weights]);

  const sum = WEIGHT_KEYS.reduce((acc, { key }) => acc + weights[key], 0);
  const isValid = Math.abs(sum - 100) < 0.01;

  function handleWeightChange(key: RecommendationWeightKey, value: number) {
    setWeights((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    if (!isValid) return;
    setSaving(true);
    setError(null);
    try {
      const updates = WEIGHT_KEYS.map(({ key }) => ({
        weight_key: key,
        weight_value: weights[key],
      }));
      const res = await fetch("/api/admin/recommendation-weights", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error("Failed to save");
      setSaved(true);
    } catch {
      setError("Failed to save weights. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.container}>
      <p className={styles.notice}>
        Changes apply to new recommendations within 5 minutes.
      </p>

      <div className={styles.weights}>
        {WEIGHT_KEYS.map(({ key, label }) => (
          <div key={key} className={styles.weightRow}>
            <label className={styles.weightLabel} htmlFor={`weight-${key}`}>
              {label}
            </label>
            <input
              id={`weight-${key}`}
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={weights[key]}
              onChange={(e) => handleWeightChange(key, Number(e.target.value))}
              className={styles.weightInput}
            />
            <span className={styles.weightUnit}>%</span>
          </div>
        ))}
      </div>

      <div className={styles.summary}>
        <span className={isValid ? styles.sumValid : styles.sumInvalid}>
          Sum: {sum.toFixed(1)}%
        </span>
        {!isValid && (
          <span className={styles.sumError}>Weights must sum to 100%</span>
        )}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.saveButton}
          onClick={handleSave}
          disabled={saving || !isValid}
        >
          {saving ? "Saving..." : "Save weights"}
        </button>
        {saved && <span className={styles.saved}>Saved</span>}
        {error && <span className={styles.error}>{error}</span>}
      </div>
    </div>
  );
}