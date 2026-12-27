import { useRef, useCallback } from "react";
import { trackEventVoid, type BehaviouralEventType } from "@/services/behavioural.service";

/**
 * Hook for fire-and-forget behavioural event tracking from mobile.
 *
 * Includes session-scoped impression deduplication for `listing_viewed`
 * events — each listing is tracked at most once per component lifecycle
 * (mount). Re-mounts (e.g. navigation away and back) will track again,
 * which is acceptable because the decay function downweights old events.
 *
 * Usage:
 *   const { trackListingView, trackSearch, track } = useBehaviouralTracking();
 *   trackListingView("listing-uuid", { category_id: "cat-uuid" });
 */
export function useBehaviouralTracking() {
  const viewedRef = useRef<Set<string>>(new Set());

  const track = useCallback(
    (
      eventType: BehaviouralEventType,
      eventContext?: Record<string, unknown>,
      isExplicit?: boolean,
    ) => {
      trackEventVoid({ eventType, eventContext, isExplicit });
    },
    [],
  );

  /**
   * Track a listing view — deduplicated within this component lifecycle.
   * Returns true if the event was tracked, false if deduplicated.
   */
  const trackListingView = useCallback(
    (listingId: string, eventContext?: Record<string, unknown>): boolean => {
      if (viewedRef.current.has(listingId)) return false;
      viewedRef.current.add(listingId);
      trackEventVoid({
        eventType: "listing_viewed",
        eventContext: { listing_id: listingId, ...eventContext },
      });
      return true;
    },
    [],
  );

  const trackSearch = useCallback(
    (query: string, resultCount: number, eventContext?: Record<string, unknown>) => {
      trackEventVoid({
        eventType: "search_executed",
        eventContext: { query, result_count: resultCount, ...eventContext },
      });
    },
    [],
  );

  const trackFiltersSelected = useCallback(
    (filters: Record<string, unknown>) => {
      trackEventVoid({
        eventType: "filters_selected",
        eventContext: filters,
      });
    },
    [],
  );

  const trackCategoryExplored = useCallback(
    (categoryId: string, categoryName?: string) => {
      trackEventVoid({
        eventType: "category_explored",
        eventContext: { category_id: categoryId, category_name: categoryName },
      });
    },
    [],
  );

  const trackRecommendationClick = useCallback(
    (listingId: string, relevanceScore?: number) => {
      trackEventVoid({
        eventType: "recommendation_click",
        eventContext: {
          listing_id: listingId,
          relevance_score: relevanceScore,
        },
      });
    },
    [],
  );

  const trackRecommendationDismissed = useCallback((listingId: string) => {
    trackEventVoid({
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