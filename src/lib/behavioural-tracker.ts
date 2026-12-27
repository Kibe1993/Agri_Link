"use client";

import { useRef, useCallback } from "react";
import { apiClient } from "@/lib/axios-client";

/**
 * Client-side behavioural event tracker for the web app.
 *
 * Sends events to POST /api/behavioural/events (202 Accepted).
 * Fire-and-forget — errors are swallowed to avoid disrupting UX.
 *
 * Includes session-scoped impression deduplication for `listing_viewed`
 * — each listing is tracked at most once per component lifecycle.
 */

export type BehaviouralEventType =
  | "search_executed"
  | "filters_selected"
  | "listing_viewed"
  | "listing_saved"
  | "listing_unsave"
  | "seller_contacted"
  | "enquiry_made"
  | "negative_feedback"
  | "recommendation_dismissed"
  | "recommendation_click"
  | "saved_search_create"
  | "category_explored"
  | "listing_liked"
  | "listing_disliked"
  | "comment_posted"
  | "comment_liked";

type EventPayload = {
  eventType: BehaviouralEventType;
  eventContext?: Record<string, unknown>;
  isExplicit?: boolean;
};

function sendEvent(payload: EventPayload): void {
  void apiClient
    .post("/api/behavioural/events", payload)
    .catch(() => {});
}

/**
 * Hook for fire-and-forget behavioural tracking from client components.
 *
 * Usage:
 *   "use client";
 *   const { trackListingView } = useBehaviouralTracking();
 *   useEffect(() => { trackListingView(listing.id, { category_id: listing.category_id }); }, [listing.id]);
 */
export function useBehaviouralTracking() {
  const viewedRef = useRef<Set<string>>(new Set());

  const track = useCallback(
    (
      eventType: BehaviouralEventType,
      eventContext?: Record<string, unknown>,
      isExplicit?: boolean,
    ) => {
      sendEvent({ eventType, eventContext, isExplicit });
    },
    [],
  );

  const trackListingView = useCallback(
    (listingId: string, eventContext?: Record<string, unknown>): boolean => {
      if (viewedRef.current.has(listingId)) return false;
      viewedRef.current.add(listingId);
      sendEvent({
        eventType: "listing_viewed",
        eventContext: { listing_id: listingId, ...eventContext },
      });
      return true;
    },
    [],
  );

  const trackSearch = useCallback(
    (query: string, resultCount: number, eventContext?: Record<string, unknown>) => {
      sendEvent({
        eventType: "search_executed",
        eventContext: { query, result_count: resultCount, ...eventContext },
      });
    },
    [],
  );

  const trackFiltersSelected = useCallback(
    (filters: Record<string, unknown>) => {
      sendEvent({
        eventType: "filters_selected",
        eventContext: filters,
      });
    },
    [],
  );

  const trackCategoryExplored = useCallback(
    (categoryId: string, categoryName?: string) => {
      sendEvent({
        eventType: "category_explored",
        eventContext: { category_id: categoryId, category_name: categoryName },
      });
    },
    [],
  );

  const trackRecommendationClick = useCallback(
    (listingId: string, relevanceScore?: number) => {
      sendEvent({
        eventType: "recommendation_click",
        eventContext: { listing_id: listingId, relevance_score: relevanceScore },
      });
    },
    [],
  );

  const trackRecommendationDismissed = useCallback((listingId: string) => {
    sendEvent({
      eventType: "recommendation_dismissed",
      eventContext: { listing_id: listingId },
      isExplicit: true,
    });
  }, []);

  return {
    track,
    trackListingView,
    trackSearch,
    trackFiltersSelected,
    trackCategoryExplored,
    trackRecommendationClick,
    trackRecommendationDismissed,
  };
}