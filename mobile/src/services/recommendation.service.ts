import { apiGet, apiPost, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";

export type RecommendationSignals = {
  category_match_score: number;
  geographic_distance_km: number | null;
  attribute_compat_score: number;
  price_compat_score: number;
  freshness_score: number;
  seller_reliability_score: number;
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

export type RecommendationResult = {
  recommendations: RecommendationItem[];
  secondarySuggestions: [];
  total: number;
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
  excludeListingIds?: string[];
  limit?: number;
  offset?: number;
};

export type RecommendationFeedback = {
  feedbackType: "dismissed" | "not_relevant" | "useful";
};

export async function getRecommendations(
  params: RecommendationParams,
): Promise<ApiResult<RecommendationResult>> {
  try {
    const queryParams: Record<string, string | string[]> = {};
    if (params.categoryId) queryParams.categoryId = params.categoryId;
    if (params.subcategoryId) queryParams.subcategoryId = params.subcategoryId;
    if (params.minPrice !== undefined) queryParams.minPrice = String(params.minPrice);
    if (params.maxPrice !== undefined) queryParams.maxPrice = String(params.maxPrice);
    if (params.locationId) queryParams.locationId = params.locationId;
    if (params.radiusKm !== undefined) queryParams.radiusKm = String(params.radiusKm);
    if (params.originLat !== undefined) queryParams.originLat = String(params.originLat);
    if (params.originLng !== undefined) queryParams.originLng = String(params.originLng);
    if (params.excludeListingIds && params.excludeListingIds.length > 0) {
      queryParams.excludeListingIds = params.excludeListingIds.join(",");
    }
    if (params.limit !== undefined) queryParams.limit = String(params.limit);
    if (params.offset !== undefined) queryParams.offset = String(params.offset);

    return await apiGet<RecommendationResult>(endpoints.recommendations, queryParams);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function submitRecommendationFeedback(
  listingId: string,
  feedback: RecommendationFeedback,
): Promise<ApiResult<{ success: boolean }>> {
  try {
    const response = await apiPost<{ success?: boolean }>(
      endpoints.recommendationFeedback(listingId),
      feedback,
    );
    if (!response.ok) {
      return fail(response.error ?? { code: "unknown", message: "Failed", statusCode: 0 });
    }
    return ok({ success: response.data?.success ?? true });
  } catch (error) {
    return fail(normaliseError(error));
  }
}