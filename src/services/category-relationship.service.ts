import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import type { Database } from "@/types/database.types";

type CategoryRelationship = Database["public"]["Tables"]["category_relationship"]["Row"];
type CategoryRelationshipInsert = Database["public"]["Tables"]["category_relationship"]["Insert"];
type CategoryRelationshipUpdate = Database["public"]["Tables"]["category_relationship"]["Update"];

export type RelatedCategory = {
  id: string;
  source_category_id: string;
  target_category_id: string;
  target_category_name: string;
  target_category_slug: string;
  relationship_type: "directional" | "bidirectional";
  display_label: string;
  sort_order: number;
};

export async function getRelatedCategories(categoryId: string): Promise<RelatedCategory[]> {
  const supabase = await getSupabasePublic();

  const { data: sourceRels } = await supabase
    .from("category_relationship")
    .select(`
      id,
      source_category_id,
      target_category_id,
      relationship_type,
      display_label,
      sort_order,
      target:target_category_id ( id, name, slug )
    `)
    .eq("source_category_id", categoryId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const { data: bidirRels } = await supabase
    .from("category_relationship")
    .select(`
      id,
      source_category_id,
      target_category_id,
      relationship_type,
      display_label,
      sort_order,
      target:source_category_id ( id, name, slug )
    `)
    .eq("target_category_id", categoryId)
    .eq("relationship_type", "bidirectional")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const results: RelatedCategory[] = [];

  for (const rel of (sourceRels as Array<Record<string, unknown>> | null) ?? []) {
    const target = rel.target as { id: string; name: string; slug: string } | null;
    if (target) {
      results.push({
        id: rel.id as string,
        source_category_id: rel.source_category_id as string,
        target_category_id: rel.target_category_id as string,
        target_category_name: target.name,
        target_category_slug: target.slug,
        relationship_type: rel.relationship_type as "directional" | "bidirectional",
        display_label: rel.display_label as string,
        sort_order: rel.sort_order as number,
      });
    }
  }

  for (const rel of (bidirRels as Array<Record<string, unknown>> | null) ?? []) {
    const target = rel.target as { id: string; name: string; slug: string } | null;
    if (target) {
      results.push({
        id: rel.id as string,
        source_category_id: rel.source_category_id as string,
        target_category_id: rel.target_category_id as string,
        target_category_name: target.name,
        target_category_slug: target.slug,
        relationship_type: rel.relationship_type as "directional" | "bidirectional",
        display_label: rel.display_label as string,
        sort_order: rel.sort_order as number,
      });
    }
  }

  return results;
}

export async function getAllRelationships(): Promise<CategoryRelationship[]> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_relationship")
    .select("*")
    .order("source_category_id", { ascending: true })
    .order("sort_order", { ascending: true });

  if (error || !data) return [];
  return data as CategoryRelationship[];
}

export async function createRelationship(
  input: CategoryRelationshipInsert,
  adminClerkUserId: string,
): Promise<CategoryRelationship> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_relationship")
    .insert({ ...input, created_by: adminClerkUserId })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create relationship: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: adminClerkUserId,
    action: "create_category_relationship",
    entity_type: "category_relationship",
    entity_id: (data as CategoryRelationship).id,
    after: { ...data },
  });

  return data as CategoryRelationship;
}

export async function updateRelationship(
  id: string,
  input: CategoryRelationshipUpdate,
  adminClerkUserId: string,
): Promise<CategoryRelationship> {
  const supabase = await getSupabaseServiceRole();

  const { data: before } = await supabase
    .from("category_relationship")
    .select("*")
    .eq("id", id)
    .single();

  const { data, error } = await supabase
    .from("category_relationship")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to update relationship: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: adminClerkUserId,
    action: "update_category_relationship",
    entity_type: "category_relationship",
    entity_id: id,
    before: before as Record<string, unknown> | null,
    after: { ...data },
  });

  return data as CategoryRelationship;
}

export async function deleteRelationship(
  id: string,
  adminClerkUserId: string,
): Promise<void> {
  const supabase = await getSupabaseServiceRole();

  const { data: before } = await supabase
    .from("category_relationship")
    .select("*")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("category_relationship")
    .delete()
    .eq("id", id);

  if (error) {
    throw new Error(`Failed to delete relationship: ${error.message}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: adminClerkUserId,
    action: "delete_category_relationship",
    entity_type: "category_relationship",
    entity_id: id,
    before: before as Record<string, unknown> | null,
  });
}