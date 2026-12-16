"use client";

import { useState, type FormEvent } from "react";
import { Search, Sparkles } from "lucide-react";
import { NLSearchInput } from "@/components/nl-search-input";
import styles from "./search-field.module.css";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
};

type SearchMode = "keyword" | "natural-language";

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = "Search...",
  autoFocus = false,
}: SearchFieldProps) {
  const [mode, setMode] = useState<SearchMode>("keyword");

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit?.();
  }

  function toggleMode() {
    setMode((prev) => (prev === "keyword" ? "natural-language" : "keyword"));
  }

  return (
    <div className={styles.container}>
      <div className={styles.searchArea}>
        {mode === "keyword" ? (
          <form onSubmit={handleSubmit} className={styles.form} role="search">
            <Search className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
              className={styles.input}
              autoFocus={autoFocus}
              aria-label={placeholder}
            />
          </form>
        ) : (
          <NLSearchInput />
        )}
      </div>
      <button
        type="button"
        className={styles.modeToggle}
        onClick={toggleMode}
        aria-label={`Switch to ${mode === "keyword" ? "natural language" : "keyword"} search`}
        title={mode === "keyword" ? "Switch to natural language search" : "Switch to keyword search"}
      >
        {mode === "keyword" ? (
          <Sparkles className={styles.modeIcon} aria-hidden="true" />
        ) : (
          <Search className={styles.modeIcon} aria-hidden="true" />
        )}
        <span className={styles.modeLabel}>{mode === "keyword" ? "AI" : "Keyword"}</span>
      </button>
    </div>
  );
}