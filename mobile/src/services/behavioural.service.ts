import { apiPost, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";

/**
 * Event types matching the web behavioural schema and DB enum
 * (migration 197 — 16 types total).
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

export type BehaviouralEventInput = {
  eventType: BehaviouralEventType;
  eventContext?: Record<string, unknown>;
  isExplicit?: boolean;
};

/**
 * Fire-and-forget behavioural event tracking.
 * The API returns 202 Accepted; errors are swallowed to avoid
 * disrupting the user experience.
 */
export async function trackEvent(
  input: BehaviouralEventInput,
): Promise<ApiResult<{ accepted?: boolean }>> {
  try {
    return await apiPost<{ accepted?: boolean }>(
      endpoints.behaviouralEvents,
      {
        eventType: input.eventType,
        eventContext: input.eventContext ?? {},
        isExplicit: input.isExplicit ?? false,
      },
    );
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/**
 * Non-throwing variant for use in fire-and-forget call sites.
 * Logs nothing on failure — behavioural tracking is best-effort.
 */
export function trackEventVoid(input: BehaviouralEventInput): void {
  void trackEvent(input).catch(() => {});
}