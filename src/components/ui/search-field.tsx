"use client";

import { type FormEvent } from "react";
import { Search } from "lucide-react";
import { NLSearchInput } from "@/components/nl-search-input";
import styles from "./search-field.module.css";

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
};

export function SearchField({
  value,
  onChange,
  onSubmit,
  placeholder = "Search...",
  autoFocus = false,
}: SearchFieldProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSubmit?.();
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
      <div className={styles.nlWrapper}>
        <NLSearchInput />
      </div>
    </div>
  );
}