// pricing_rule is for non-publication actions (subscriptions, featured upgrades,
// renewals). It must NOT be used for listing publication fee — that authority
// belongs to bracket_token_rate (see pricing-bracket.service.ts and the
// authorise_publication RPC in migration 161).

import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabasePublic } from "@/lib/supabase/public";
import { requirePermission } from "@/lib/permissions";
import { writeAuditLog } from "@/services/audit.service";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";

import { z } from "zod";

type PricingRuleRow = Database["public"]["Tables"]["pricing_rule"]["Row"];
type PricingRuleInsert = Database["public"]["Tables"]["pricing_rule"]["Insert"];
type PricingRuleUpdate = Database["public"]["Tables"]["pricing_rule"]["Update"];

export type PricingRule = PricingRuleRow;

export const createPricingRuleSchema = z.object({
  rule_key: z.string().min(1).max(200),
  offering_family: z.enum(["physical_product", "professional_service", "institutional_offer"]).optional().nullable(),
  capability: z.string().optional().nullable(),
  action_type: z.enum(["listing_fee", "featured_upgrade", "renewal", "subscription", "advertising_fee"]).optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  duration_days: z.number().int().positive().optional().nullable(),
  subscription_package: z.enum(["starter", "growth", "premium"]).optional().nullable(),
  price: z.number().nonnegative(),
  currency: z.string().default("KES"),
  specificity: z.number().int().min(0).default(0),
  priority: z.number().int().default(0),
  description: z.string().optional().nullable(),
});

export type CreatePricingRuleInput = z.infer<typeof createPricingRuleSchema>;

export const updatePricingRuleSchema = z.object({
  price: z.number().nonnegative().optional(),
  is_active: z.boolean().optional(),
  specificity: z.number().int().min(0).optional(),
  priority: z.number().int().optional(),
  description: z.string().optional().nullable(),
});

export type UpdatePricingRuleInput = z.infer<typeof updatePricingRuleSchema>;

export async function resolvePrice(
  offeringFamily: Database["public"]["Enums"]["offering_family_enum"],
  capability: Database["public"]["Enums"]["capability_enum"] | null,
  actionType: Database["public"]["Enums"]["pricing_action_enum"],
  categoryId: string | null = null,
  durationDays: number | null = null,
  subscriptionPackage: Database["public"]["Enums"]["subscription_package_enum"] | null = null,
): Promise<number> {
  const supabase = await getSupabasePublic();
  const params = {
    p_offering_family: offeringFamily,
    p_capability: capability,
    p_action_type: actionType,
    p_category_id: categoryId,
    p_duration_days: durationDays,
    p_subscription_package: subscriptionPackage,
  } as unknown as Database["public"]["Functions"]["resolve_price"]["Args"];
  const { data, error } = await supabase.rpc("resolve_price", params);

  if (error) throw new Error(`Failed to resolve price: ${error.message}`);
  if (data === null) {
    throw new Error(
      `No pricing rule found for family=${offeringFamily}, capability=${capability}, action=${actionType}`,
    );
  }
  return data as number;
}

export async function listPricingRules(): Promise<PricingRule[]> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("pricing_rule")
    .select("*")
    .order("rule_key");
  if (error) throw new Error(`Failed to list pricing rules: ${error.message}`);
  return (data as PricingRule[] | null) ?? [];
}

export async function createPricingRule(
  session: Session,
  input: CreatePricingRuleInput,
): Promise<PricingRule> {
  requirePermission(session, "admin:pricing:update");
  const parsed = createPricingRuleSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const insertValue: PricingRuleInsert = {
    rule_key: parsed.rule_key,
    offering_family: parsed.offering_family ?? null,
    capability: (parsed.capability as PricingRuleInsert["capability"]) ?? null,
    action_type: (parsed.action_type as PricingRuleInsert["action_type"]) ?? null,
    category_id: parsed.category_id ?? null,
    duration_days: parsed.duration_days ?? null,
    subscription_package: (parsed.subscription_package as PricingRuleInsert["subscription_package"]) ?? null,
    price: parsed.price,
    currency: parsed.currency,
    specificity: parsed.specificity,
    priority: parsed.priority,
    description: parsed.description ?? null,
    updated_by: session.profile?.id ?? null,
  };

  const { data, error } = await supabase
    .from("pricing_rule")
    .insert(insertValue)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create pricing rule: ${error?.message ?? "unknown"}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "pricing_rule_create",
    entity_type: "pricing_rule",
    entity_id: parsed.rule_key,
    before: null,
    after: { price: parsed.price, specificity: parsed.specificity },
    reason: `Created pricing rule ${parsed.rule_key}`,
  });

  return data as PricingRule;
}

export async function updatePricingRule(
  session: Session,
  id: string,
  input: UpdatePricingRuleInput,
): Promise<PricingRule> {
  requirePermission(session, "admin:pricing:update");
  const parsed = updatePricingRuleSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const updateValue: PricingRuleUpdate = {
    ...parsed,
    updated_by: session.profile?.id ?? undefined,
  };

  const { data, error } = await supabase
    .from("pricing_rule")
    .update(updateValue)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update pricing rule: ${error?.message ?? "unknown"}`);
  return data as PricingRule;
}