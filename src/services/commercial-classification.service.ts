import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type {
  CommercialBracket,
  ClassificationResult,
  MaterialChangeResult,
  PostingActivity,
} from "@/types/unified-profile.types";

export async function classifyListing(
  categoryId: string,
  activity: PostingActivity,
  _content?: { title?: string; description?: string },
  _profileContext?: { activities?: string[] },
): Promise<ClassificationResult> {
  // start_discussion is NOT a listing activity. Discussions live on a separate
  // "What People Say" page and must never enter the listing table.
  // The schema (postingActivitySchema) excludes this value, but we defend
  // in depth here in case of a direct API call with a stale enum value.
  if ((activity as string) === "start_discussion") {
    throw new Error(
      "start_discussion is not a listing activity. Discussions must use the discussion API, not listing creation.",
    );
  }

  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("category_bracket_mapping")
    .select("bracket_id, commercial_pricing_bracket!inner(id, name, display_name, description, is_active, created_at, updated_at, updated_by)")
    .eq("category_id", categoryId)
    .eq("activity", activity)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) {
    // Fallback: no explicit category→bracket mapping, but the activity still
    // determines the bracket via bracket_token_rate. This ensures every
    // commercial listing gets a bracket even for categories not yet seeded
    // in category_bracket_mapping (e.g. expanded service subcategories).
    const { data: fallbackData } = await supabase
      .from("bracket_token_rate")
      .select("commercial_pricing_bracket!inner(id, name, display_name, description, is_active, created_at, updated_at, updated_by)")
      .eq("activity", activity)
      .eq("is_active", true)
      .eq("commercial_pricing_bracket.is_active", true)
      .limit(1)
      .maybeSingle();

    if (fallbackData) {
      const fallback = fallbackData as unknown as {
        commercial_pricing_bracket: CommercialBracket;
      };
      return {
        isCommercial: true,
        bracket: fallback.commercial_pricing_bracket,
        reason: `No category mapping found; bracket resolved from activity ${activity}`,
        source: "unmapped",
      };
    }

    return {
      isCommercial: true,
      bracket: null,
      reason: "No category-to-bracket mapping found and no bracket token rate for this activity",
      source: "unmapped",
    };
  }

  const mapping = data as unknown as {
    bracket_id: string;
    commercial_pricing_bracket: CommercialBracket;
  };

  return {
    isCommercial: true,
    bracket: mapping.commercial_pricing_bracket,
    reason: `Category mapped to ${mapping.commercial_pricing_bracket.display_name} bracket`,
    source: "category_mapping",
  };
}

export async function persistClassification(
  listingId: string,
  classification: ClassificationResult,
  activity?: PostingActivity,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const { error } = await supabase
    .from("listing")
    .update({
      commercial_classification: classification.isCommercial,
      commercial_bracket_id: classification.bracket?.id ?? null,
      posting_activity: activity ?? null,
      last_reclassified_at: new Date().toISOString(),
    })
    .eq("id", listingId);

  if (error) throw new Error(`Failed to persist classification: ${error.message}`);
}

export function detectMaterialChange(
  oldListing: { category_id: string; title: string; description: string | null },
  newListing: { category_id: string; title: string; description: string | null },
): MaterialChangeResult {
  const changedFields: string[] = [];

  if (oldListing.category_id !== newListing.category_id) {
    changedFields.push("category_id");
  }

  if (oldListing.title !== newListing.title) {
    const oldLen = oldListing.title.length;
    const newLen = newListing.title.length;
    const maxLen = Math.max(oldLen, newLen);
    if (maxLen > 0) {
      const diff = levenshtein(oldListing.title, newListing.title);
      if (diff / maxLen > 0.3) {
        changedFields.push("title");
      }
    }
  }

  if (oldListing.description !== newListing.description) {
    const oldDesc = oldListing.description ?? "";
    const newDesc = newListing.description ?? "";
    const maxLen = Math.max(oldDesc.length, newDesc.length);
    if (maxLen > 0) {
      const diff = levenshtein(oldDesc, newDesc);
      if (diff / maxLen > 0.5) {
        changedFields.push("description");
      }
    }
  }

  return {
    isMaterial: changedFields.length > 0,
    changedFields,
  };
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const d: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) d[i]![0]! = i;
  for (let j = 0; j <= n; j++) d[0]![j]! = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i]![j]! = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
    }
  }

  return d[m]![n]!;
}