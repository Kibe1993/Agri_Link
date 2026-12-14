import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import type { RecommendationWeights, RecommendationWeightKey, WeightUpdate } from "@/types/recommendation.types";

let cachedWeights: RecommendationWeights | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

const DEFAULT_WEIGHTS: RecommendationWeights = {
  category_match: 30,
  geographic_relevance: 25,
  attribute_compatibility: 20,
  price_compatibility: 10,
  listing_freshness: 10,
  seller_reliability: 5,
};

export async function getWeights(): Promise<RecommendationWeights> {
  const now = Date.now();
  if (cachedWeights && now < cacheExpiry) {
    return cachedWeights;
  }

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("recommendation_weight")
    .select("weight_key, weight_value");

  if (error || !data || data.length === 0) {
    return DEFAULT_WEIGHTS;
  }

  const weights = { ...DEFAULT_WEIGHTS };
  for (const row of data) {
    const key = row.weight_key as RecommendationWeightKey;
    weights[key] = Number(row.weight_value);
  }

  cachedWeights = weights;
  cacheExpiry = now + CACHE_TTL_MS;
  return weights;
}

export function invalidateCache(): void {
  cachedWeights = null;
  cacheExpiry = 0;
}

export async function updateWeights(
  updates: WeightUpdate[],
  adminClerkUserId: string,
): Promise<RecommendationWeights> {
  const sum = updates.reduce((acc, w) => acc + w.weight_value, 0);
  if (Math.abs(sum - 100) > 0.01) {
    throw new Error(`Weights must sum to 100, got ${sum}`);
  }

  const currentWeights = await getWeights();

  const supabase = await getSupabaseServiceRole();

  for (const update of updates) {
    const { error } = await supabase
      .from("recommendation_weight")
      .update({
        weight_value: update.weight_value,
        updated_by: adminClerkUserId,
        updated_at: new Date().toISOString(),
      })
      .eq("weight_key", update.weight_key);

    if (error) {
      throw new Error(`Failed to update weight ${update.weight_key}: ${error.message}`);
    }
  }

  await writeAuditLog({
    admin_clerk_user_id: adminClerkUserId,
    action: "update_recommendation_weights",
    entity_type: "recommendation_weight",
    entity_id: "weights",
    before: { weights: currentWeights },
    after: { weights: updates },
  });

  invalidateCache();
  return getWeights();
}