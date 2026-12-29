"use client";

import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { apiClient } from "@/lib/axios-client";
import { useBehaviouralTracking } from "@/lib/behavioural-tracker";
import styles from "./recommendation-card-wrapper.module.css";

type Props = {
  listingId: string;
  relevanceScore?: number;
  children: ReactNode;
};

/**
 * Client-side wrapper for recommendation cards.
 * - Tracks `recommendation_click` when the user clicks the card
 * - Shows a dismiss (X) button that calls the feedback API
 *   and tracks `recommendation_dismissed`
 * - Fades out on dismiss (parent re-renders to remove)
 */
export function RecommendationCardWrapper({ listingId, relevanceScore, children }: Props) {
  const { trackRecommendationClick, trackRecommendationDismissed } = useBehaviouralTracking();
  const [dismissed, setDismissed] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  async function handleDismiss(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (dismissing) return;
    setDismissing(true);
    trackRecommendationDismissed(listingId);
    try {
      await apiClient.post(`/recommendations/${listingId}/feedback`, {
        feedbackType: "dismissed",
      });
      setDismissed(true);
    } catch {
      // Re-enable on failure so the user can retry
      setDismissing(false);
    }
  }

  if (dismissed) return null;

  return (
    <div
      className={styles.wrapper}
      onClick={() => trackRecommendationClick(listingId, relevanceScore)}
    >
      {children}
      <button
        type="button"
        className={styles.dismissButton}
        onClick={handleDismiss}
        disabled={dismissing}
        aria-label="Dismiss recommendation"
      >
        <X className={styles.dismissIcon} />
      </button>
    </div>
  );
}