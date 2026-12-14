export type AlertFrequency = "instant" | "daily" | "weekly" | "disabled";

export type SavedSearchCriteria = {
  query?: string;
  category_id?: string;
  subcategory_id?: string;
  county?: string;
  locality?: string;
  min_price?: number;
  max_price?: number;
  seller_type?: string;
  condition?: string;
  attributes?: Record<string, unknown>;
  radius_km?: number;
  origin_lat?: number;
  origin_lng?: number;
};

export type SavedSearch = {
  id: string;
  buyer_profile_id: string;
  name: string;
  search_criteria: SavedSearchCriteria;
  preferences: Record<string, unknown>;
  alert_frequency: AlertFrequency;
  is_paused: boolean;
  criteria_hash: string;
  created_at: string;
  updated_at: string;
};

export type SavedSearchInput = {
  name: string;
  search_criteria: SavedSearchCriteria;
  preferences?: Record<string, unknown>;
  alert_frequency?: AlertFrequency;
};

export type SavedSearchMatch = {
  id: string;
  saved_search_id: string;
  listing_id: string;
  relevance_score: number | null;
  explanation: string | null;
  notification_sent: boolean;
  notified_at: string | null;
  created_at: string;
};

export type SavedSearchWithMatchCount = SavedSearch & {
  match_count: number;
  unread_match_count: number;
};