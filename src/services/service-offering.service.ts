import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createServiceOfferingSchema,
  updateServiceOfferingSchema,
} from "@/schemas/service-offering.schema";
import type {
  CreateServiceOfferingInput,
  UpdateServiceOfferingInput,
  ListServiceOfferingsQuery,
} from "@/schemas/service-offering.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

type ServiceOfferingRow = Database["public"]["Tables"]["service_offering"]["Row"];
type ServiceOfferingInsert = Database["public"]["Tables"]["service_offering"]["Insert"];
type ServiceOfferingUpdate = Database["public"]["Tables"]["service_offering"]["Update"];

export type ServiceOffering = ServiceOfferingRow;

const ROLE_HIERARCHY: Record<string, number> = {
  owner: 5,
  administrator: 4,
  manager: 3,
  listing_manager: 2,
  authorised_representative: 2,
  staff_member: 1,
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

async function generateUniqueSlug(
  supabase: SupabaseClient<Database, "public">,
  baseSlug: string,
): Promise<string> {
  let slug = baseSlug || "service-offering";
  let suffix = 0;
  for (;;) {
    const { data } = await supabase
      .from("service_offering")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!data) return slug;
    suffix++;
    slug = `${baseSlug}-${suffix}`;
    if (suffix > 100) return `${baseSlug}-${Date.now()}`;
  }
}

async function generateReference(
  supabase: SupabaseClient<Database, "public">,
): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const seq =
      String(Date.now()).slice(-6) +
      String(Math.floor(Math.random() * 1000)).padStart(3, "0");
    const reference = `SVC-${seq}`;
    const { data } = await supabase
      .from("service_offering")
      .select("id")
      .eq("reference", reference)
      .maybeSingle();
    if (!data) return reference;
  }
  return `SVC-${Date.now()}`;
}

async function requireOfferingOwnership(
  session: Session,
  offering: ServiceOffering,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);

  if (
    offering.provider_profile_id !== null &&
    offering.provider_profile_id === session.profile.id
  ) {
    return;
  }

  if (offering.organisation_id !== null) {
    const supabase = await getSupabaseServiceRole();
    const { data: member } = await supabase
      .from("organisation_member")
      .select("role, status")
      .eq("organisation_id", offering.organisation_id)
      .eq("profile_id", session.profile.id)
      .eq("status", "active")
      .maybeSingle();
    if (member && (ROLE_HIERARCHY[member.role as string] ?? 0) >= 2) {
      return;
    }
  }

  throw new AuthorizationError("You do not own this service offering", 403);
}

export async function createServiceOffering(
  session: Session,
  input: CreateServiceOfferingInput,
): Promise<ServiceOffering> {
  if (!session.profile)
    throw new AuthorizationError("Profile required to create service offerings", 400);
  const parsed = createServiceOfferingSchema.parse(input);

  if (parsed.organisation_id) {
    const supabase = await getSupabaseServiceRole();
    const { data: member } = await supabase
      .from("organisation_member")
      .select("role, status")
      .eq("organisation_id", parsed.organisation_id)
      .eq("profile_id", session.profile.id)
      .eq("status", "active")
      .maybeSingle();
    if (!member || (ROLE_HIERARCHY[member.role as string] ?? 0) < 2) {
      throw new AuthorizationError(
        "You must be an authorised representative or higher to create offerings for this organisation",
        403,
      );
    }
  }

  const supabase = await getSupabaseServiceRole();
  const baseSlug = slugify(parsed.title);

  const maxRetries = 3;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const slug = await generateUniqueSlug(supabase, baseSlug);
    const reference = await generateReference(supabase);

    const insertValue: ServiceOfferingInsert = {
      provider_profile_id: session.profile.id,
      organisation_id: parsed.organisation_id ?? null,
      category_id: parsed.category_id,
      title: parsed.title,
      slug,
      reference,
      description: parsed.description ?? null,
      pricing_model: parsed.pricing_model,
      price: parsed.price ?? null,
      price_unit: parsed.price_unit ?? null,
      coverage_areas: parsed.coverage_areas as unknown as ServiceOfferingInsert["coverage_areas"],
      availability: parsed.availability as unknown as ServiceOfferingInsert["availability"],
      attributes: parsed.attributes as unknown as ServiceOfferingInsert["attributes"],
      location_id: parsed.location_id ?? null,
      contact_preferences: parsed.contact_preferences as unknown as ServiceOfferingInsert["contact_preferences"],
      expires_at: parsed.expires_at ?? null,
      status: "draft",
      moderation_status: "pending_review",
    };

    const { data, error } = await supabase
      .from("service_offering")
      .insert(insertValue)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505" && attempt < maxRetries - 1) continue;
      throw new Error(`Failed to create service offering: ${error.message}`);
    }
    return data as ServiceOffering;
  }

  throw new Error("Failed to create service offering after maximum retries");
}

export async function getServiceOffering(id: string): Promise<ServiceOffering> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("service_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) throw new NotFoundError("Service offering not found");
  return data as ServiceOffering;
}

export async function updateServiceOffering(
  session: Session,
  id: string,
  input: UpdateServiceOfferingInput,
): Promise<ServiceOffering> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const parsed = updateServiceOfferingSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data: existing, error: fetchError } = await supabase
    .from("service_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) throw new NotFoundError("Service offering not found");
  const offering = existing as ServiceOffering;

  await requireOfferingOwnership(session, offering);

  const updateValue: ServiceOfferingUpdate = {
    ...parsed,
    attributes: parsed.attributes
      ? (parsed.attributes as unknown as ServiceOfferingUpdate["attributes"])
      : undefined,
    coverage_areas: parsed.coverage_areas
      ? (parsed.coverage_areas as unknown as ServiceOfferingUpdate["coverage_areas"])
      : undefined,
    availability: parsed.availability
      ? (parsed.availability as unknown as ServiceOfferingUpdate["availability"])
      : undefined,
  };

  const { data, error } = await supabase
    .from("service_offering")
    .update(updateValue)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data)
    throw new Error(`Failed to update service offering: ${error?.message ?? "unknown"}`);
  return data as ServiceOffering;
}

export async function publishServiceOffering(
  session: Session,
  id: string,
): Promise<ServiceOffering> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("service_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Service offering not found");
  const offering = existing as ServiceOffering;
  await requireOfferingOwnership(session, offering);

  // Auto-approve: no admin moderation required. Paying the token is sufficient.
  const { error: updateError } = await supabase
    .from("service_offering")
    .update({
      status: "active",
      moderation_status: "approved",
      published_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError) throw new Error(`Failed to publish service offering: ${updateError.message}`);

  const { data, error } = await supabase
    .from("service_offering")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data)
    throw new Error(`Failed to fetch updated offering: ${error?.message ?? "unknown"}`);
  return data as ServiceOffering;
}

export async function archiveServiceOffering(
  session: Session,
  id: string,
): Promise<ServiceOffering> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("service_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Service offering not found");
  const offering = existing as ServiceOffering;
  await requireOfferingOwnership(session, offering);

  const { error: rpcError } = await supabase.rpc("transition_service_offering_status", {
    p_offering_id: id,
    p_new_status: "archived",
    p_actor: session.clerkUserId,
    p_reason: "Archived by owner",
  });

  if (rpcError) throw new Error(`Failed to archive service offering: ${rpcError.message}`);

  const { data, error } = await supabase
    .from("service_offering")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data)
    throw new Error(`Failed to fetch updated offering: ${error?.message ?? "unknown"}`);
  return data as ServiceOffering;
}

export async function listServiceOfferings(
  filters: ListServiceOfferingsQuery,
): Promise<{ data: ServiceOffering[]; total: number }> {
  const supabase = await getSupabasePublic();
  const offset = (filters.page - 1) * filters.limit;

  let query = supabase
    .from("service_offering")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .range(offset, offset + filters.limit - 1)
    .order("created_at", { ascending: false });

  if (filters.category_id) query = query.eq("category_id", filters.category_id);
  if (filters.pricing_model) query = query.eq("pricing_model", filters.pricing_model);
  if (filters.organisation_id) query = query.eq("organisation_id", filters.organisation_id);
  if (filters.provider_profile_id)
    query = query.eq("provider_profile_id", filters.provider_profile_id);
  if (filters.location_id) query = query.eq("location_id", filters.location_id);
  if (filters.search) query = query.ilike("title", `%${filters.search}%`);

  const { data, error, count } = await query;

  if (error) throw new Error(`Failed to list service offerings: ${error.message}`);
  return {
    data: (data as ServiceOffering[] | null) ?? [],
    total: count ?? 0,
  };
}