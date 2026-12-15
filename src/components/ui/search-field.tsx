"use client";

import { type FormEvent } from "react";
import { Search, Sparkles } from "lucide-react";
import { NLSearchInput } from "@/components/nl-search-input";
import styles from "./search-field.module.css";

type SearchMode = "keyword" | "natural-language";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  mode?: SearchMode;
  onModeChange?: (mode: SearchMode) => void;
  autoFocus?: boolean;
};

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = "Search...",
  mode = "keyword",
  onModeChange,
  autoFocus = false,
}: SearchFieldProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit?.();
  }

  if (mode === "natural-language") {
    return (
      <div className={styles.container}>
        <div className={styles.nlWrapper}>
          <NLSearchInput />
        </div>
        {onModeChange && (
          <button
            type="button"
            className={styles.modeToggle}
            onClick={() => onModeChange("keyword")}
            aria-label="Switch to keyword search"
          >
            <Search className={styles.modeIcon} aria-hidden="true" />
            <span className={styles.modeLabel}>Keyword</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={styles.container}>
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
      {onModeChange && (
        <button
          type="button"
          className={styles.modeToggle}
          onClick={() => onModeChange("natural-language")}
          aria-label="Switch to natural language search"
        >
          <Sparkles className={styles.modeIcon} aria-hidden="true" />
          <span className={styles.modeLabel}>Natural language</span>
        </button>
      )}
    </div>
  );
}