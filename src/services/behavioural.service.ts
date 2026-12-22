import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getEnv } from "@/lib/env";
import { logError } from "@/lib/logger";
import type { Database } from "@/types/database.types";
import type {
  BehaviouralEventInput,
  PersonalizationSignals,
  BehaviouralEventType,
} from "@/types/behavioural.types";
import { EXPLICIT_EVENT_WEIGHT, INFERRED_EVENT_WEIGHT } from "@/types/behavioural.types";

export async function recordEvent(input: BehaviouralEventInput): Promise<void> {
  try {
    const supabase = await getSupabaseServiceRole();
    const { error } = await supabase.from("behavioural_event").insert({
      buyer_profile_id: input.buyerProfileId,
      event_type: input.eventType as unknown as Database["public"]["Tables"]["behavioural_event"]["Insert"]["event_type"],
      event_context: (input.eventContext ?? {}) as unknown as Database["public"]["Tables"]["behavioural_event"]["Insert"]["event_context"],
      is_explicit: input.isExplicit ?? false,
    });
    if (error) {
      logError("behavioural.record_failed", {
      event_type: input.eventType as unknown as Database["public"]["Tables"]["behavioural_event"]["Insert"]["event_type"],
        error: error.message,
      });
    }
  } catch (err) {
    logError("behavioural.record_exception", {
      event_type: input.eventType,
      error: err instanceof Error ? err.message : "unknown",
    });
  }
}

export async function getPersonalizationSignals(
  buyerProfileId: string,
): Promise<PersonalizationSignals> {
  const supabase = await getSupabaseServiceRole();

  const { data } = await supabase
    .from("behavioural_event")
    .select("event_type, event_context, is_explicit, decayed_weight")
    .eq("buyer_profile_id", buyerProfileId)
    .order("created_at", { ascending: false })
    .limit(500);

  const events = (data as Array<{
    event_type: BehaviouralEventType;
    event_context: Record<string, unknown>;
    is_explicit: boolean;
    decayed_weight: number;
  }> | null) ?? [];

  const categoryMap = new Map<string, number>();
  const locationMap = new Map<string, number>();
  const negativeSet = new Set<string>();
  const savedSearchCatSet = new Set<string>();

  for (const event of events) {
    const weight = event.is_explicit
      ? EXPLICIT_EVENT_WEIGHT
      : INFERRED_EVENT_WEIGHT * event.decayed_weight;

    const categoryId = event.event_context.category_id as string | undefined;
    if (categoryId) {
      categoryMap.set(categoryId, (categoryMap.get(categoryId) ?? 0) + weight);
    }

    const geoEntityId = event.event_context.geo_entity_id as string | undefined;
    if (geoEntityId) {
      locationMap.set(geoEntityId, (locationMap.get(geoEntityId) ?? 0) + weight);
    }

    const listingId = event.event_context.listing_id as string | undefined;
    if (listingId && (event.event_type === "negative_feedback" || event.event_type === "recommendation_dismissed")) {
      negativeSet.add(listingId);
    }

    if (event.event_type === "listing_saved" && categoryId) {
      savedSearchCatSet.add(categoryId);
    }
  }

  return {
    categoryAffinities: Array.from(categoryMap.entries())
      .map(([categoryId, w]) => ({ categoryId, weight: w }))
      .sort((a, b) => b.weight - a.weight),
    locationAffinities: Array.from(locationMap.entries())
      .map(([geoEntityId, w]) => ({ geoEntityId, weight: w }))
      .sort((a, b) => b.weight - a.weight),
    negativeListingIds: Array.from(negativeSet),
    savedSearchCategoryIds: Array.from(savedSearchCatSet),
  };
}

export async function applyBehaviouralDecay(): Promise<number> {
  const env = getEnv();
  const supabase = await getSupabaseServiceRole();

  const { data, error } = await supabase.rpc("apply_behavioural_decay", {
    p_half_life_days: env.BEHAVIOURAL_DECAY_HALF_LIFE_DAYS,
    p_retention_days: env.BEHAVIOURAL_EVENT_RETENTION_DAYS,
  });

  if (error) {
    logError("behavioural.decay_failed", { error: error.message });
    return 0;
  }

  return (data as number) ?? 0;
}