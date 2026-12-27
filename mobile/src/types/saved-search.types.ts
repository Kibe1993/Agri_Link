export type SavedSearchCriteria = {
  query?: string;
  category_id?: string;
  subcategory_id?: string;
  county?: string;
  geo_entity_id?: string;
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

export type AlertFrequency = "instant" | "daily" | "weekly" | "disabled";

export type SavedSearch = {
  id: string;
  name: string;
  search_criteria: SavedSearchCriteria;
  preferences: Record<string, unknown>;
  alert_frequency: AlertFrequency;
  is_paused: boolean;
  match_count: number;
  unread_match_count: number;
  last_checked_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CreateSavedSearchInput = {
  name: string;
  search_criteria: SavedSearchCriteria;
  preferences?: Record<string, unknown>;
  alert_frequency?: AlertFrequency;
};

export type UpdateSavedSearchInput = {
  name?: string;
  search_criteria?: SavedSearchCriteria;
  preferences?: Record<string, unknown>;
  alert_frequency?: AlertFrequency;
  is_paused?: boolean;
};