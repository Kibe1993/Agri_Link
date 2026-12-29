import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getEnv } from "@/lib/env";
import { getWeights } from "@/services/recommendation-weight.service";
import { getPersonalizationSignals, recordEvent } from "@/services/behavioural.service";
import type { Database } from "@/types/database.types";
import type {
  RecommendationParams,
  RecommendationResult,
  RecommendationCandidate,
  RecommendationItem,
  RecommendationSignals,
  RecommendationWeights,
  RecommendationFeedbackInput,
  SecondarySuggestion,
} from "@/types/recommendation.types";

export class RecommendationError extends Error {
  constructor(message: string, public override readonly cause?: unknown) {
    super(message);
    this.name = "RecommendationError";
  }
}

type RpcResult = {
  results: RecommendationCandidate[];
  total: number;
};

function geoScore(distanceKm: number | null, radiusKm?: number): number {
  if (distanceKm == null) return 0.5;
  if (radiusKm == null || radiusKm === 0) return Math.max(0, 1 - distanceKm / 100);
  return Math.max(0, 1 - distanceKm / radiusKm);
}

export function generateExplanation(
  signals: RecommendationSignals,
  weights: RecommendationWeights,
  params: RecommendationParams,
): string {
  const reasons: string[] = [];

  if (signals.category_match_score >= 1.0 && params.categoryId) {
    reasons.push("Matches your selected category");
  } else if (signals.category_match_score >= 0.5) {
    reasons.push("In a related category");
  }

  if (signals.geographic_distance_km != null && params.radiusKm != null) {
    reasons.push(`Within your preferred distance of ${Math.round(signals.geographic_distance_km)} km`);
  }

  if (signals.attribute_compat_score >= 1.0 && params.attributes) {
    reasons.push("Matches your requested attributes");
  }

  if (signals.price_compat_score >= 1.0 && (params.minPrice != null || params.maxPrice != null)) {
    reasons.push("Within your budget");
  }

  if (signals.freshness_score >= 0.7) {
    reasons.push("Recently listed");
  }

  if (signals.seller_reliability_score >= 0.8) {
    reasons.push("From a verified seller");
  }

  if (reasons.length === 0) {
    if (weights.category_match > 0) reasons.push("Relevant to your search");
    else reasons.push("Recently listed on Agrilink");
  }

  return reasons.join(" · ");
}

function composeScore(
  signals: RecommendationSignals,
  weights: RecommendationWeights,
  params: RecommendationParams,
): number {
  const base =
    weights.category_match * signals.category_match_score +
    weights.geographic_relevance * geoScore(signals.geographic_distance_km, params.radiusKm) +
    weights.attribute_compatibility * signals.attribute_compat_score +
    weights.price_compatibility * signals.price_compat_score +
    weights.listing_freshness * signals.freshness_score +
    weights.seller_reliability * signals.seller_reliability_score;

  return base / 100;
}

export async function getRecommendations(
  params: RecommendationParams,
): Promise<RecommendationResult> {
  const env = getEnv();
  const limit = Math.min(params.limit ?? 20, 100);
  const offset = params.offset ?? 0;

  const origin =
    params.originLat != null && params.originLng != null
      ? `POINT(${params.originLng} ${params.originLat})`
      : null;

  let effectiveCategoryId = params.categoryId;
  let effectiveExcludedIds = params.excludeListingIds ?? [];

  if (params.buyerProfileId) {
    try {
      const signals = await getPersonalizationSignals(params.buyerProfileId);
      if (!effectiveCategoryId && signals.categoryAffinities.length > 0) {
        const topAffinity = signals.categoryAffinities[0];
        if (topAffinity) effectiveCategoryId = topAffinity.categoryId;
      }
      const dismissed = await getExcludedListingIds(params.buyerProfileId);
      effectiveExcludedIds = [...new Set([...effectiveExcludedIds, ...dismissed])];
    } catch {
      // Personalization is best-effort; continue without it.
    }
  }

  const supabase = await getSupabasePublic();

  const { data, error } = await supabase.rpc("recommend_listings", {
    p_category_id: effectiveCategoryId ?? undefined,
    p_subcategory_id: params.subcategoryId ?? undefined,
    p_attributes: params.attributes as unknown as Database["public"]["Functions"]["recommend_listings"]["Args"]["p_attributes"],
    p_min_price: params.minPrice ?? undefined,
    p_max_price: params.maxPrice ?? undefined,
    p_location_id: params.locationId ?? undefined,
    p_radius_km: params.radiusKm ?? undefined,
    p_origin: origin,
    p_buyer_profile_id: params.buyerProfileId ?? undefined,
    p_exclude_listing_ids: effectiveExcludedIds.length > 0 ? effectiveExcludedIds : undefined,
    p_limit: Math.min(limit + offset, env.RECOMMENDATION_CANDIDATE_LIMIT),
    p_offset: 0,
  });

  if (error || !data) {
    throw new RecommendationError("Recommendation retrieval failed", error);
  }

  const result = data as RpcResult;
  const weights = await getWeights();

  const allCandidates = result.results;

  const scored: RecommendationItem[] = allCandidates.map((candidate) => {
    const score = composeScore(candidate.signals, weights, params);
    const explanation = generateExplanation(candidate.signals, weights, params);
    return {
      listing: candidate,
      relevanceScore: Math.min(1, Math.max(0, score)),
      explanation,
    };
  });

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);

  const recommendations = scored.slice(offset, offset + limit);

  if (params.buyerProfileId && recommendations.length > 0) {
    const serviceRole = await getSupabaseServiceRole();
    const upserts = recommendations.map((rec) => ({
      buyer_profile_id: params.buyerProfileId!,
      listing_id: rec.listing.id,
      source: "search_result" as const,
      relevance_score: rec.relevanceScore,
      explanation: rec.explanation,
    }));

    await serviceRole
      .from("recommendation")
      .upsert(upserts, { onConflict: "buyer_profile_id,listing_id,source" });
  }

  return {
    recommendations,
    secondarySuggestions: [],
    total: result.total,
  };
}

/**
 * Generate secondary suggestions from a related category when the primary
 * category has fewer than `limit` results. Falls back to an empty array
 * when the primary results are sufficient.
 */
async function getSecondarySuggestions(
  params: RecommendationParams,
  primaryIds: string[],
  limit: number,
): Promise<SecondarySuggestion[]> {
  if (primaryIds.length >= limit || !params.categoryId) return [];

  try {
    const supabase = await getSupabasePublic();
    const { data, error } = await supabase.rpc("recommend_listings", {
      p_category_id: undefined,
      p_subcategory_id: undefined,
      p_attributes: undefined,
      p_min_price: params.minPrice ?? undefined,
      p_max_price: params.maxPrice ?? undefined,
      p_location_id: params.locationId ?? undefined,
      p_radius_km: params.radiusKm ?? undefined,
      p_origin: null,
      p_buyer_profile_id: params.buyerProfileId ?? undefined,
      p_exclude_listing_ids: primaryIds,
      p_limit: limit - primaryIds.length,
      p_offset: 0,
    });

    if (error || !data) return [];
    const result = data as RpcResult;
    const weights = await getWeights();

    return result.results.map((candidate) => ({
      listing: candidate,
      relatedCategoryName: "Related",
      explanation: generateExplanation(candidate.signals, weights, params),
    }));
  } catch {
    return [];
  }
}

export async function getRecommendationsWithSecondary(
  params: RecommendationParams,
): Promise<RecommendationResult> {
  const primary = await getRecommendations(params);
  const secondary = await getSecondarySuggestions(
    params,
    primary.recommendations.map((r) => r.listing.id),
    params.limit ?? 20,
  );
  return { ...primary, secondarySuggestions: secondary };
}

export async function dismissRecommendation(
  input: RecommendationFeedbackInput,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const { error: feedbackError } = await supabase.from("recommendation_feedback").insert({
    buyer_profile_id: input.buyerProfileId,
    listing_id: input.listingId,
    feedback_type: input.feedbackType,
  });

  if (feedbackError) {
    throw new RecommendationError("Failed to record feedback", feedbackError);
  }

  await supabase
    .from("recommendation")
    .update({ is_dismissed: true })
    .eq("buyer_profile_id", input.buyerProfileId)
    .eq("listing_id", input.listingId);

  // Record behavioural event so the personalization engine learns from dismissals.
  // This closes the feedback loop: dismissed listings influence future recommendations.
  await recordEvent({
    buyerProfileId: input.buyerProfileId,
    eventType: "recommendation_dismissed",
    eventContext: {
      listing_id: input.listingId,
      feedback_type: input.feedbackType,
    },
    isExplicit: true,
  });
}

export async function getExcludedListingIds(buyerProfileId: string): Promise<string[]> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("recommendation_feedback")
    .select("listing_id")
    .eq("buyer_profile_id", buyerProfileId)
    .in("feedback_type", ["dismissed", "not_relevant"]);

  if (!data) return [];
  return data.map((row) => (row as { listing_id: string }).listing_id);
}