import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { createOrganisationSchema, updateOrganisationSchema } from "@/schemas/organisation.schema";
import type { CreateOrganisationInput, UpdateOrganisationInput } from "@/schemas/organisation.schema";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Database } from "@/types/database.types";

type OrganisationRow = Database["public"]["Tables"]["organisation"]["Row"];
type OrganisationInsert = Database["public"]["Tables"]["organisation"]["Insert"];
type OrganisationUpdate = Database["public"]["Tables"]["organisation"]["Update"];
type OrgMemberInsert = Database["public"]["Tables"]["organisation_member"]["Insert"];

export type Organisation = OrganisationRow;

async function requireOrgMembership(
  session: Session,
  organisationId: string,
  minRoles?: string[],
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();
  let query = supabase
    .from("organisation_member")
    .select("id")
    .eq("organisation_id", organisationId)
    .eq("profile_id", session.profile.id)
    .eq("status", "active");
  if (minRoles && minRoles.length > 0) {
    query = query.in("role", minRoles as Database["public"]["Enums"]["organisation_role_enum"][]);
  }
  const { data, error } = await query.maybeSingle();
  if (error) throw new Error(`Membership check failed: ${error.message}`);
  if (!data) throw new AuthorizationError("You do not have permission to manage this organisation", 403);
}

export async function createOrganisation(
  session: Session,
  input: CreateOrganisationInput,
): Promise<Organisation> {
  const parsed = createOrganisationSchema.parse(input);
  if (!session.profile) throw new AuthorizationError("Profile required", 401);

  const supabase = await getSupabaseServiceRole();

  const insertValue: OrganisationInsert = {
    name: parsed.name,
    slug: parsed.slug,
    description: parsed.description ?? null,
    logo_url: parsed.logo_url ?? null,
    organisation_type: parsed.organisation_type,
    business_type: parsed.business_type ?? null,
    phone: parsed.phone ?? null,
    email: parsed.email ?? null,
    website: parsed.website ?? null,
    location_text: parsed.location_text ?? null,
    county_id: parsed.county_id ?? null,
    registration_number: parsed.registration_number ?? null,
    metadata: parsed.metadata as unknown as OrganisationInsert["metadata"],
    created_by: session.profile.id,
  };

  const { data: orgData, error: orgError } = await supabase
    .from("organisation")
    .insert(insertValue)
    .select("*")
    .single();
  if (orgError || !orgData) {
    if (orgError?.code === "23505") throw new AuthorizationError("Slug already exists", 409);
    throw new Error(`Failed to create organisation: ${orgError?.message ?? "unknown"}`);
  }

  const memberInsert: OrgMemberInsert = {
    organisation_id: orgData.id,
    profile_id: session.profile.id,
    role: "owner",
    status: "active",
    joined_at: new Date().toISOString(),
  };
  const { error: memberError } = await supabase
    .from("organisation_member")
    .insert(memberInsert);
  if (memberError) throw new Error(`Failed to create owner membership: ${memberError.message}`);

  return orgData as Organisation;
}

export async function getOrganisation(id: string): Promise<Organisation> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("organisation")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Failed to get organisation: ${error.message}`);
  if (!data) throw new NotFoundError("Organisation not found");
  return data as Organisation;
}

export async function updateOrganisation(
  session: Session,
  id: string,
  input: UpdateOrganisationInput,
): Promise<Organisation> {
  const parsed = updateOrganisationSchema.parse(input);
  await requireOrgMembership(session, id, ["owner", "administrator"]);

  const supabase = await getSupabaseServiceRole();
  const updateValue: OrganisationUpdate = {
    name: parsed.name,
    slug: parsed.slug,
    description: parsed.description ?? null,
    logo_url: parsed.logo_url ?? null,
    business_type: parsed.business_type ?? null,
    phone: parsed.phone ?? null,
    email: parsed.email ?? null,
    website: parsed.website ?? null,
    location_text: parsed.location_text ?? null,
    county_id: parsed.county_id ?? null,
    registration_number: parsed.registration_number ?? null,
    metadata: parsed.metadata as unknown as OrganisationUpdate["metadata"],
  };

  const { data: orgData, error: orgError } = await supabase
    .from("organisation")
    .update(updateValue)
    .eq("id", id)
    .select("*")
    .single();
  if (orgError || !orgData) throw new Error(`Failed to update organisation: ${orgError?.message ?? "unknown"}`);
  return orgData as Organisation;
}

export async function listOrganisations(
  filters: { organisation_type?: string; page?: number; limit?: number } = {},
): Promise<{ data: Organisation[]; total: number }> {
  const supabase = await getSupabaseServiceRole();
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const offset = (page - 1) * limit;

  let query = supabase
    .from("organisation")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.organisation_type) {
    query = query.eq(
      "organisation_type",
      filters.organisation_type as Database["public"]["Enums"]["organisation_type_enum"],
    );
  }

  const { data, error, count } = await query;
  if (error) throw new Error(`Failed to list organisations: ${error.message}`);
  return { data: (data ?? []) as Organisation[], total: count ?? 0 };
}

export async function deleteOrganisation(
  session: Session,
  id: string,
): Promise<void> {
  await requireOrgMembership(session, id, ["owner"]);

  const supabase = await getSupabaseServiceRole();
  const { error } = await supabase
    .from("organisation")
    .update({ status: "dissolved" })
    .eq("id", id);
  if (error) throw new Error(`Failed to dissolve organisation: ${error.message}`);
}

export async function upgradeBusinessProfileToOrganisation(
  session: Session,
  businessProfileId: string,
  organisationType: string,
): Promise<Organisation> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);

  const supabase = await getSupabaseServiceRole();
  const { data: bp, error: bpError } = await supabase
    .from("business_profile")
    .select("*")
    .eq("id", businessProfileId)
    .eq("profile_id", session.profile.id)
    .maybeSingle();
  if (bpError || !bp) throw new NotFoundError("Business profile not found");

  const slug = (bp.business_name ?? `org-${bp.id}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  const org = await createOrganisation(session, {
    name: bp.business_name,
    slug,
    description: bp.business_description ?? undefined,
    organisation_type: organisationType as CreateOrganisationInput["organisation_type"],

    email: bp.business_email ?? undefined,
    location_text: bp.business_location ?? undefined,
    business_type: bp.business_type ?? undefined,
  });

  const { error: linkError } = await supabase
    .from("business_profile")
    .update({ organisation_id: org.id })
    .eq("id", businessProfileId);
  if (linkError) throw new Error(`Failed to link business profile: ${linkError.message}`);

  return org;
}