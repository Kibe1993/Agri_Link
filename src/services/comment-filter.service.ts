import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import {
  normaliseText,
  detectPromotionalPatterns,
  detectSignals,
  redactPii,
  computeBodyHash,
} from "@/lib/comment-filter-patterns";
import type { FilterResult, OfferingTargetRef } from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP } from "@/types/interaction.types";

const DUPLICATE_WINDOW_MINUTES = 60;

export type FilterContext = {
  authorProfileId: string;
  offeringRef: OfferingTargetRef;
  offeringTitle?: string | null;
  offeringDescription?: string | null;
  parentCommentId?: string | null;
};

export async function evaluateComment(
  rawBody: string,
  context: FilterContext,
): Promise<FilterResult> {
  try {
    const normalised = normaliseText(rawBody);
    if (normalised.length === 0) {
      return { allowed: false, flagged: true, category: "spam", matchedPatterns: { reason: "empty_after_normalisation" } };
    }

    const bodyHash = computeBodyHash(normalised);

    const supabase = await getSupabaseServiceRole();
    const duplicateWindow = new Date(Date.now() - DUPLICATE_WINDOW_MINUTES * 60 * 1000).toISOString();
    const { data: duplicate } = await supabase
      .from("listing_comment")
      .select("id")
      .eq("author_profile_id", context.authorProfileId)
      .eq("body_hash", bodyHash)
      .gte("created_at", duplicateWindow)
      .limit(1)
      .maybeSingle();

    if (duplicate) {
      return { allowed: false, flagged: true, category: "duplicate", matchedPatterns: { window_minutes: DUPLICATE_WINDOW_MINUTES } };
    }

    const promotionalMatches = detectPromotionalPatterns(normalised);
    const signals = detectSignals(normalised);

    if (promotionalMatches.length > 0) {
      const hasUnrelatedOffer = promotionalMatches.some((m) => m.pattern === "unrelated_offer");
      const hasCatalogue = promotionalMatches.some((m) => m.pattern === "catalogue");
      const hasContactSolicitation = promotionalMatches.some((m) => m.pattern === "contact_solicitation");
      const hasRepeatedPricing = promotionalMatches.some((m) => m.pattern === "repeated_pricing");

      if (hasUnrelatedOffer || hasCatalogue || hasRepeatedPricing) {
        return {
          allowed: false,
          flagged: true,
          category: "listing_circumvention",
          matchedPatterns: { matches: promotionalMatches },
        };
      }

      if (hasContactSolicitation && signals.hasPhone && signals.hasUrl) {
        return {
          allowed: false,
          flagged: true,
          category: "contact_solicitation",
          matchedPatterns: { matches: promotionalMatches, signals },
        };
      }
    }

    return { allowed: true };
  } catch (error) {
    console.error("[comment-filter] internal error — fail closed:", error);
    return {
      allowed: false,
      flagged: false,
      category: "internal_error",
      matchedPatterns: { error: error instanceof Error ? error.message : "unknown" },
    };
  }
}

export async function logFilteredComment(
  rawBody: string,
  result: Extract<FilterResult, { allowed: false }>,
  context: FilterContext,
): Promise<void> {
  try {
    const supabase = await getSupabaseServiceRole();
    const redacted = redactPii(normaliseText(rawBody));
    const targetCategory = TARGET_CATEGORY_MAP[context.offeringRef.category];

    await supabase.from("filtered_comment_log").insert({
      target_category: targetCategory,
      offering_id: context.offeringRef.offeringId,
      comment_text_redacted: redacted,
      filter_category: result.category,
      matched_patterns: result.matchedPatterns,
      actor_profile_id: context.authorProfileId,
      parent_comment_id: context.parentCommentId ?? null,
    });
  } catch (error) {
    console.error("[comment-filter] failed to log filtered comment:", error);
  }
}