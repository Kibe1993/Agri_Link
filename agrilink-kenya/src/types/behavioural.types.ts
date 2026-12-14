export type BehaviouralEventType =
  | "search_executed"
  | "filters_selected"
  | "listing_viewed"
  | "listing_saved"
  | "seller_contacted"
  | "enquiry_made"
  | "negative_feedback"
  | "recommendation_dismissed";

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