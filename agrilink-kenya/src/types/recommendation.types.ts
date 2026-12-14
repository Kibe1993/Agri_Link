export type RecommendationWeightKey =
  | "category_match"
  | "geographic_relevance"
  | "attribute_compatibility"
  | "price_compatibility"
  | "listing_freshness"
  | "seller_reliability";

export type RecommendationWeights = Record<RecommendationWeightKey, number>;

export type RecommendationSignals = {
  category_match_score: number;
  geographic_distance_km: number | null;
  attribute_compat_score: number;
  price_compat_score: number;
  freshness_score: number;
  seller_reliability_score: number;
};

export type RecommendationParams = {
  categoryId?: string;
  subcategoryId?: string;
  attributes?: Record<string, unknown>;
  minPrice?: number;
  maxPrice?: number;
  locationId?: string;
  radiusKm?: number;
  originLat?: number;
  originLng?: number;
  buyerProfileId?: string;
  excludeListingIds?: string[];
  limit?: number;
  offset?: number;
};

export type RecommendationCandidate = {
  id: string;
  slug: string;
  title: string;
  price: number;
  price_unit: string | null;
  condition: string;
  is_featured: boolean;
  created_at: string;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  seller_profile_id: string;
  seller_type: string;
  primary_image_url: string | null;
  geo_entity_name: string | null;
  signals: RecommendationSignals;
};

export type RecommendationItem = {
  listing: RecommendationCandidate;
  relevanceScore: number;
  explanation: string;
};

export type SecondarySuggestion = {
  listing: RecommendationCandidate;
  relatedCategoryName: string;
  explanation: string;
};

export type RecommendationResult = {
  recommendations: RecommendationItem[];
  secondarySuggestions: SecondarySuggestion[];
  total: number;
};

export type RecommendationFeedbackInput = {
  buyerProfileId: string;
  listingId: string;
  feedbackType: "dismissed" | "not_relevant" | "useful";
};

export type WeightUpdate = {
  weight_key: RecommendationWeightKey;
  weight_value: number;
};