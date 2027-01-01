// Pricing authority: bracket_token_rate is the single source of truth for
// listing publication cost (KES token_rate + integer credit_cost per bracket × activity).
// pricing_config keys are explicit fallbacks only. pricing_rule is for non-publication
// actions (subscriptions, featured upgrades, renewals) and must not be used for
// listing publication fee. The authorise_publication RPC (migration 161) reads
// bracket_token_rate at publication time and captures an immutable pricing_snapshot.

import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import { createBracketSchema, setBracketTokenRateSchema } from "@/schemas/unified-profile.schema";
import type { CreateBracketInput, SetBracketTokenRateInput } from "@/schemas/unified-profile.schema";
import type { CommercialBracket, CommercialBracketName, BracketTokenRate, PostingActivity } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";
import { calculateFee } from "@/services/payment.service";

/**
 * Resolves the listing publication fee using bracket_token_rate as the
 * primary source of truth. Falls back to pricing_config.listing_fee_standard
 * only when the listing has no commercial_bracket_id (unmapped or community).
 *
 * This mirrors the authorise_publication RPC (migration 161) which queries
 * bracket_token_rate by bracket_id with limit 1.
 */
export async function getListingFee(listing: {
  commercial_bracket_id: string | null;
  commercial_classification: boolean | null;
  posting_activity: PostingActivity | null;
}): Promise<number> {
  if (!listing.commercial_bracket_id) {
    return calculateFee("listing_fee");
  }

  const supabase = await getSupabasePublic();
  let query = supabase
    .from("bracket_token_rate")
    .select("token_rate")
    .eq("bracket_id", listing.commercial_bracket_id)
    .eq("is_active", true);

  if (listing.posting_activity) {
    query = query.eq("activity", listing.posting_activity);
  }

  const { data } = await query.limit(1).maybeSingle();

  const rate = data as { token_rate: number } | null;
  if (rate) return Number(rate.token_rate);

  return calculateFee("listing_fee");
}

export async function getTokenRate(
  bracketId: string,
  activity: PostingActivity,
): Promise<{ tokenRate: number; creditCost: number; currency: string; ruleKey: string; bracket: CommercialBracket | null }> {
  const supabase = await getSupabasePublic();

  const [rateResult, bracketResult] = await Promise.all([
    supabase
      .from("bracket_token_rate")
      .select("*")
      .eq("bracket_id", bracketId)
      .eq("activity", activity)
      .eq("is_active", true)
      .maybeSingle(),
    supabase
      .from("commercial_pricing_bracket")
      .select("*")
      .eq("id", bracketId)
      .eq("is_active", true)
      .maybeSingle(),
  ]);

  const rate = rateResult.data as unknown as BracketTokenRate | null;
  const bracket = bracketResult.data as unknown as CommercialBracket | null;

  return {
    tokenRate: rate?.token_rate ?? 0,
    creditCost: rate?.credit_cost ?? 0,
    currency: rate?.currency ?? "KES",
    ruleKey: rate?.id ?? "default",
    bracket,
  };
}

export async function listBrackets(): Promise<CommercialBracket[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("commercial_pricing_bracket")
    .select("*")
    .eq("is_active", true)
    .order("display_name");

  return (data as unknown as CommercialBracket[] | null) ?? [];
}

export async function listAllTokenRates(): Promise<Array<BracketTokenRate & { bracket_display_name: string; bracket_name: CommercialBracketName }>> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("bracket_token_rate")
    .select("*, commercial_pricing_bracket:bracket_id ( display_name, name )")
    .order("bracket_id")
    .order("activity");

  if (!data) return [];
  return (data as unknown as Array<Record<string, unknown>>).map((row) => {
    const bracket = row.commercial_pricing_bracket as { display_name: string; name: CommercialBracketName } | null;
    const { commercial_pricing_bracket: _removed, ...rate } = row;
    return {
      ...(rate as unknown as BracketTokenRate),
      bracket_display_name: bracket?.display_name ?? "Unknown",
      bracket_name: bracket?.name ?? "farmer_producer",
    };
  });
}

export async function createPricingBracket(
  session: Session,
  input: CreateBracketInput,
): Promise<CommercialBracket> {
  requirePermission(session, "admin:pricing:bracket:manage");
  const parsed = createBracketSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("commercial_pricing_bracket")
    .insert({
      name: parsed.name,
      display_name: parsed.display_name,
      description: parsed.description ?? null,
    })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create pricing bracket: ${error?.message ?? "unknown"}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "pricing_bracket_create",
    entity_type: "commercial_pricing_bracket",
    entity_id: (data as unknown as CommercialBracket).id,
    after: parsed,
  });

  return data as unknown as CommercialBracket;
}

export async function updatePricingBracket(
  session: Session,
  id: string,
  input: Partial<CreateBracketInput>,
): Promise<CommercialBracket> {
  requirePermission(session, "admin:pricing:bracket:manage");

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("commercial_pricing_bracket")
    .update({ ...input, updated_by: session.profile?.id ?? null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update pricing bracket: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "pricing_bracket_update",
    entity_type: "commercial_pricing_bracket",
    entity_id: id,
    after: input,
  });

  return data as unknown as CommercialBracket;
}

export async function setBracketTokenRate(
  session: Session,
  input: SetBracketTokenRateInput,
): Promise<BracketTokenRate> {
  requirePermission(session, "admin:token:rate:manage");
  const parsed = setBracketTokenRateSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("bracket_token_rate")
    .upsert({
      bracket_id: parsed.bracket_id,
      activity: parsed.activity,
      token_rate: parsed.token_rate,
      currency: parsed.currency,
      updated_by: session.profile?.id ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "bracket_id,activity" })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to set token rate: ${error?.message ?? "unknown"}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "bracket_token_rate_set",
    entity_type: "bracket_token_rate",
    entity_id: (data as unknown as BracketTokenRate).id,
    after: parsed,
  });

  return data as unknown as BracketTokenRate;
}