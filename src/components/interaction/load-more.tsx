"use client";

import { Loader2, ChevronDown } from "lucide-react";
import styles from "./comment-section.module.css";

type LoadMoreProps = {
  onLoad: () => void;
  loading: boolean;
  disabled?: boolean;
};

export function LoadMore({ onLoad, loading, disabled = false }: LoadMoreProps) {
  return (
    <button
      type="button"
      className={styles.loadMore}
      onClick={onLoad}
      disabled={disabled || loading}
    >
      {loading ? (
        <Loader2 size={16} className={styles.spinner} aria-hidden="true" />
      ) : (
        <ChevronDown size={16} aria-hidden="true" />
      )}
      <span>{loading ? "Loading..." : "Load more comments"}</span>
    </button>
  );
}