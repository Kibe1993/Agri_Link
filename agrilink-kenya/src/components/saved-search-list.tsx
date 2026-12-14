"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import styles from "./saved-search-list.module.css";

type SavedSearchItem = {
  id: string;
  name: string;
  alert_frequency: string;
  is_paused: boolean;
  match_count: number;
  unread_match_count: number;
  created_at: string;
};

type SavedSearchListProps = {
  searches: SavedSearchItem[];
};

export function SavedSearchList({ searches }: SavedSearchListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function handleAction(id: string, action: "pause" | "resume" | "delete") {
    setError(null);
    try {
      const response = await fetch(`/api/saved-searches/${id}`, {
        method: action === "delete" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: action === "delete" ? undefined : JSON.stringify({ is_paused: action === "pause" }),
      });
      if (!response.ok) {
        throw new Error(`Failed to ${action} search`);
      }
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  }

  if (searches.length === 0) {
    return (
      <div className={styles.empty}>
        <h2 className={styles.emptyTitle}>No saved searches yet</h2>
        <p className={styles.emptyText}>
          Save a search to get alerts when new matching listings are posted.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {error && <div className={styles.errorBanner}>{error}</div>}
      {searches.map((search) => (
        <div key={search.id} className={styles.item}>
          <div className={styles.itemHeader}>
            <h3 className={styles.itemName}>{search.name}</h3>
            <span className={search.is_paused ? styles.badgePaused : styles.badgeActive}>
              {search.is_paused ? "Paused" : search.alert_frequency}
            </span>
          </div>
          <div className={styles.itemMeta}>
            <span className={styles.metaItem}>{search.match_count} matches</span>
            {search.unread_match_count > 0 && (
              <span className={styles.metaUnread}>{search.unread_match_count} new</span>
            )}
          </div>
          <div className={styles.itemActions}>
            {search.is_paused ? (
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => handleAction(search.id, "resume")}
                disabled={isPending}
              >
                Resume
              </button>
            ) : (
              <button
                type="button"
                className={styles.actionButton}
                onClick={() => handleAction(search.id, "pause")}
                disabled={isPending}
              >
                Pause
              </button>
            )}
            <button
              type="button"
              className={styles.deleteButton}
              onClick={() => handleAction(search.id, "delete")}
              disabled={isPending}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}