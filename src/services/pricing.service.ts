import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import type { PricingConfig } from "@/types/payment.types";
import type { Session } from "@/types/auth.types";
import { NotFoundError } from "@/types/auth.types";
import { z } from "zod";

const updatePricingSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.number().min(0),
});

export async function getPricingConfig(): Promise<PricingConfig[]> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase.from("pricing_config").select("*").order("key", { ascending: true });
  return (data as PricingConfig[] | null) ?? [];
}

export async function updatePricingConfig(
  session: Session,
  key: string,
  value: number,
): Promise<PricingConfig> {
  requirePermission(session, "admin:pricing:update");
  const parsed = updatePricingSchema.safeParse({ key, value });
  if (!parsed.success) {
    throw new Error(`Invalid pricing config: ${parsed.error.message}`);
  }

  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("pricing_config")
    .select("*")
    .eq("key", key)
    .maybeSingle();

  if (!existing) throw new NotFoundError(`Pricing config "${key}" not found`);
  const previous = existing as PricingConfig;

  const { data, error } = await supabase
    .from("pricing_config")
    .update({ value, updated_by: session.clerkUserId })
    .eq("key", key)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to update pricing config: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "pricing_update",
    entity_type: "pricing_config",
    entity_id: key,
    before: { value: previous.value },
    after: { value },
    reason: `Updated ${key} from ${previous.value} to ${value}`,
  });

  return data as PricingConfig;
}