/**
 * For interaction events (listing_liked, listing_disliked, comment_posted, comment_liked),
 * `behavioural_event.buyer_profile_id` holds the **actor profile ID** — the user whose
 * engagement is being tracked. This is semantically identical to the existing "buyer whose
 * behaviour we track" meaning; the column name is lexical only (design §2.3.7). The column
 * is NOT renamed (rename would break all existing services/queries).
 *
 * **Call sites:** `comment.service.ts` (comment_posted), `reaction.service.ts`
 * (listing_liked, listing_disliked, comment_liked). Each call site passes
 * `session.profile.id` as `buyerProfileId`.
 *
 * **Rejected alternatives:** (1) Adding a separate `actor_profile_id` column — rejected
 * because it would require schema changes, new indexes, and dual-write logic for backward
 * compat. (2) Creating a separate `interaction_event` table — rejected because it would
 * fragment the behavioural signal space and require changes to `getPersonalizationSignals`.
 * The reuse approach keeps all signals in one table with no query changes.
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

export type BehaviouralEvent = {
  id: string;
  buyer_profile_id: string;
  event_type: BehaviouralEventType;
  event_context: Record<string, unknown>;
  is_explicit: boolean;
  decayed_weight: number;
  created_at: string;
};

export type BehaviouralEventInput = {
  buyerProfileId: string;
  eventType: BehaviouralEventType;
  eventContext?: Record<string, unknown>;
  isExplicit?: boolean;
};

export type PersonalizationSignals = {
  categoryAffinities: Array<{ categoryId: string; weight: number }>;
  locationAffinities: Array<{ geoEntityId: string; weight: number }>;
  negativeListingIds: string[];
  savedSearchCategoryIds: string[];
};

export const EXPLICIT_EVENT_WEIGHT = 0.3;
export const INFERRED_EVENT_WEIGHT = 0.05;