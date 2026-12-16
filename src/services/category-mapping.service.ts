import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import { createCategoryMappingSchema } from "@/schemas/unified-profile.schema";
import type { CreateCategoryMappingInput } from "@/schemas/unified-profile.schema";
import type { CategoryBracketMapping, CommercialBracket, PostingActivity } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";

export async function resolveBracket(
  categoryId: string,
  activity: PostingActivity,
): Promise<CommercialBracket | null> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("category_bracket_mapping" as never)
    .select("commercial_pricing_bracket!inner(*)")
    .eq("category_id", categoryId)
    .eq("activity", activity)
    .eq("is_active", true)
    .maybeSingle();

  if (!data) return null;
  return (data as unknown as { commercial_pricing_bracket: CommercialBracket }).commercial_pricing_bracket;
}

export async function listMappings(): Promise<CategoryBracketMapping[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("category_bracket_mapping" as never)
    .select("*")
    .eq("is_active", true)
    .order("category_id");

  return (data as unknown as CategoryBracketMapping[] | null) ?? [];
}

export async function createCategoryMapping(
  session: Session,
  input: CreateCategoryMappingInput,
): Promise<CategoryBracketMapping> {
  requirePermission(session, "admin:pricing:update");
  const parsed = createCategoryMappingSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_bracket_mapping" as never)
    .insert({
      category_id: parsed.category_id,
      bracket_id: parsed.bracket_id,
      activity: parsed.activity,
    })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create category mapping: ${error?.message ?? "unknown"}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "category_mapping_create",
    entity_type: "category_bracket_mapping",
    entity_id: (data as unknown as CategoryBracketMapping).id,
    after: parsed,
  });

  return data as unknown as CategoryBracketMapping;
}

export async function updateCategoryMapping(
  session: Session,
  id: string,
  input: Partial<CreateCategoryMappingInput>,
): Promise<CategoryBracketMapping> {
  requirePermission(session, "admin:pricing:update");

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_bracket_mapping" as never)
    .update({ ...input, updated_by: session.profile?.id ?? null, updated_at: new Date().toISOString() } as never)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update category mapping: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "category_mapping_update",
    entity_type: "category_bracket_mapping",
    entity_id: id,
    after: input,
  });

  return data as unknown as CategoryBracketMapping;
}