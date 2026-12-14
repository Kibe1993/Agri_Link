import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { requirePermission } from "@/lib/permissions";
import { writeAuditLog } from "@/services/audit.service";
import type { Session } from "@/types/auth.types";
import type { GeographicalEntity, GeoHierarchyNode, GeoEntityType } from "@/types/geo.types";

export class GeoServiceError extends Error {
  constructor(message: string, public override readonly cause?: unknown) {
    super(message);
    this.name = "GeoServiceError";
  }
}

export async function getGeoHierarchy(
  parentId?: string,
  entityType?: GeoEntityType,
): Promise<GeoHierarchyNode[]> {
  const supabase = await getSupabasePublic();
  let query = supabase.from("geographical_entity").select("*").order("sort_order", { ascending: true });

  if (parentId) {
    query = query.eq("parent_id", parentId);
  } else if (entityType) {
    query = query.eq("entity_type", entityType);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  const entities = data as GeographicalEntity[];
  return buildHierarchy(entities, parentId ?? null);
}

function buildHierarchy(entities: GeographicalEntity[], parentId: string | null): GeoHierarchyNode[] {
  return entities
    .filter((e) => (parentId === null ? e.parent_id === null : e.parent_id === parentId))
    .map((e) => ({
      ...e,
      children: buildHierarchy(entities, e.id),
    }));
}

export async function searchGeoEntities(query: string, limit = 20): Promise<GeographicalEntity[]> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("geographical_entity")
    .select("*")
    .or(`name.ilike.%${query}%,aliases.cs.{${query}}`)
    .order("sort_order", { ascending: true })
    .limit(limit);

  if (error || !data) return [];
  return data as GeographicalEntity[];
}

export async function getGeoEntityById(id: string): Promise<GeographicalEntity | null> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("geographical_entity")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as GeographicalEntity | null) ?? null;
}

export async function getGeoEntityBySlug(slug: string): Promise<GeographicalEntity | null> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("geographical_entity")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  return (data as GeographicalEntity | null) ?? null;
}

export async function createGeoEntity(
  session: Session,
  input: {
    entity_type: GeoEntityType;
    name: string;
    slug: string;
    parent_id?: string;
    geo_point?: string;
    is_verified?: boolean;
    aliases?: string[];
    sort_order?: number;
  },
): Promise<GeographicalEntity> {
  requirePermission(session, "admin:audit:trigger");

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("geographical_entity")
    .insert(input)
    .select("*")
    .single();

  if (error || !data) {
    throw new GeoServiceError(`Failed to create geo entity: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "geo_entity_create",
    entity_type: "geographical_entity",
    entity_id: (data as GeographicalEntity).id,
    after: { name: input.name, slug: input.slug },
  });

  return data as GeographicalEntity;
}

export async function updateGeoEntity(
  session: Session,
  entityId: string,
  input: {
    name?: string;
    slug?: string;
    parent_id?: string | null;
    geo_point?: string | null;
    is_verified?: boolean;
    aliases?: string[];
    sort_order?: number;
  },
): Promise<GeographicalEntity> {
  requirePermission(session, "admin:audit:trigger");

  const supabase = await getSupabaseServiceRole();
  const { data: existing } = await supabase
    .from("geographical_entity")
    .select("*")
    .eq("id", entityId)
    .maybeSingle();

  if (!existing) throw new GeoServiceError("Geo entity not found");
  const previous = existing as GeographicalEntity;

  const { data, error } = await supabase
    .from("geographical_entity")
    .update(input)
    .eq("id", entityId)
    .select("*")
    .single();

  if (error || !data) {
    throw new GeoServiceError(`Failed to update geo entity: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "geo_entity_update",
    entity_type: "geographical_entity",
    entity_id: entityId,
    before: { name: previous.name, is_verified: previous.is_verified },
    after: input,
  });

  return data as GeographicalEntity;
}