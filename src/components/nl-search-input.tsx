"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { NLInterpretationResult, InterpretedFilters } from "@/types/nl-search.types";
import { InterpretedFiltersDisplay } from "./interpreted-filters-display";
import styles from "./nl-search-input.module.css";

/**
 * Map interpreted NL filters to marketplace query params.
 * Only includes params that have values.
 */
function filtersToSearchParams(filters: InterpretedFilters, phrase: string): URLSearchParams {
  const params = new URLSearchParams();
  // Always include the original phrase as the keyword query
  params.set("q", phrase);

  if (filters.category) params.set("category", filters.category);
  if (filters.subcategory) params.set("subcategory", filters.subcategory);
  if (filters.geo_entity_id) params.set("county", filters.geo_entity_id);
  if (filters.price_min != null) params.set("minPrice", String(filters.price_min));
  if (filters.price_max != null) params.set("maxPrice", String(filters.price_max));

  return params;
}

export function NLSearchInput() {
  const router = useRouter();
  const [phrase, setPhrase] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<NLInterpretationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!phrase.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/search/natural-language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phrase }),
      });
      if (!res.ok) throw new Error("Failed to interpret");
      const data = (await res.json()) as { ok: boolean; data: NLInterpretationResult };
      setResult(data.data);

      // Execute the search by redirecting to /marketplace with the interpreted filters.
      // If there are ambiguities, don't redirect — let the user resolve them first.
      if (data.data.ambiguities.length === 0) {
        const params = filtersToSearchParams(data.data.interpretedFilters, phrase.trim());
        router.push(`/marketplace?${params.toString()}`);
      }
    } catch {
      setError("Failed to interpret your request. Please try using the standard search.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <form onSubmit={handleSubmit} className={styles.form}>
        <input
          type="text"
          value={phrase}
          onChange={(e) => setPhrase(e.target.value)}
          placeholder="Describe what you need..."
          className={styles.input}
          disabled={loading}
        />
        <button type="submit" className={styles.button} disabled={loading || !phrase.trim()}>
          {loading ? "Interpreting..." : "Search"}
        </button>
      </form>
      {error && <p className={styles.error}>{error}</p>}
      {result && <InterpretedFiltersDisplay result={result} />}
    </div>
  );
}