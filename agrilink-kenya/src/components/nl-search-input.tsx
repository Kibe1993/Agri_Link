"use client";

import { useState } from "react";
import type { NLInterpretationResult } from "@/types/nl-search.types";
import { InterpretedFiltersDisplay } from "./interpreted-filters-display";
import styles from "./nl-search-input.module.css";

export function NLSearchInput() {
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