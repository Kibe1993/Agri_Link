import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createInstitutionalOfferingSchema,
  updateInstitutionalOfferingSchema,
} from "@/schemas/institutional-offering.schema";
import type {
  CreateInstitutionalOfferingInput,
  UpdateInstitutionalOfferingInput,
  ListInstitutionalOfferingsQuery,
} from "@/schemas/institutional-offering.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

type InstitutionalOfferingRow = Database["public"]["Tables"]["institutional_offering"]["Row"];
type InstitutionalOfferingInsert =
  Database["public"]["Tables"]["institutional_offering"]["Insert"];
type InstitutionalOfferingUpdate =
  Database["public"]["Tables"]["institutional_offering"]["Update"];

export type InstitutionalOffering = InstitutionalOfferingRow;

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
  let slug = baseSlug || "institutional-offering";
  let suffix = 0;
  for (;;) {
    const { data } = await supabase
      .from("institutional_offering")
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
    const reference = `INST-${seq}`;
    const { data } = await supabase
      .from("institutional_offering")
      .select("id")
      .eq("reference", reference)
      .maybeSingle();
    if (!data) return reference;
  }
  return `INST-${Date.now()}`;
}

async function requireOrgMembership(
  session: Session,
  organisationId: string,
  minRoleValue = 2,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();
  const { data: member, error } = await supabase
    .from("organisation_member")
    .select("role, status")
    .eq("organisation_id", organisationId)
    .eq("profile_id", session.profile.id)
    .eq("status", "active")
    .maybeSingle();

  if (error) throw new Error(`Failed to verify membership: ${error.message}`);
  if (!member || (ROLE_HIERARCHY[member.role as string] ?? 0) < minRoleValue) {
    throw new AuthorizationError(
      "You must be an authorised representative or higher to manage this institutional offering",
      403,
    );
  }
}

export async function createInstitutionalOffering(
  session: Session,
  input: CreateInstitutionalOfferingInput,
): Promise<InstitutionalOffering> {
  if (!session.profile)
    throw new AuthorizationError("Profile required to create institutional offerings", 400);
  const parsed = createInstitutionalOfferingSchema.parse(input);

  await requireOrgMembership(session, parsed.organisation_id);

  const supabase = await getSupabaseServiceRole();
  const baseSlug = slugify(parsed.title);

  const maxRetries = 3;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const slug = await generateUniqueSlug(supabase, baseSlug);
    const reference = await generateReference(supabase);

    const insertValue: InstitutionalOfferingInsert = {
      organisation_id: parsed.organisation_id,
      created_by: session.profile.id,
      category_id: parsed.category_id,
      title: parsed.title,
      slug,
      reference,
      description: parsed.description ?? null,
      offering_type: parsed.offering_type,
      eligibility_criteria:
        parsed.eligibility_criteria as unknown as InstitutionalOfferingInsert["eligibility_criteria"],
      intended_beneficiaries: parsed.intended_beneficiaries,
      geographic_availability:
        parsed.geographic_availability as unknown as InstitutionalOfferingInsert["geographic_availability"],
      application_requirements:
        parsed.application_requirements as unknown as InstitutionalOfferingInsert["application_requirements"],
      interest_rate_min: parsed.interest_rate_min ?? null,
      interest_rate_max: parsed.interest_rate_max ?? null,
      loan_amount_min: parsed.loan_amount_min ?? null,
      loan_amount_max: parsed.loan_amount_max ?? null,
      repayment_term_min_months: parsed.repayment_term_min_months ?? null,
      repayment_term_max_months: parsed.repayment_term_max_months ?? null,
      repayment_info: parsed.repayment_info ?? null,
      insurance_coverage:
        parsed.insurance_coverage as unknown as InstitutionalOfferingInsert["insurance_coverage"],
      fees: parsed.fees as unknown as InstitutionalOfferingInsert["fees"],
      terms_and_conditions: parsed.terms_and_conditions ?? null,
      application_method: parsed.application_method,
      external_application_url: parsed.external_application_url ?? null,
      contact_instructions: parsed.contact_instructions ?? null,
      enquiry_method: parsed.enquiry_method ?? null,
      contact_phone: parsed.contact_phone ?? null,
      contact_email: parsed.contact_email ?? null,
      attributes: parsed.attributes as unknown as InstitutionalOfferingInsert["attributes"],
      location_id: parsed.location_id ?? null,
      expires_at: parsed.expires_at ?? null,
      status: "draft",
      moderation_status: "pending_review",
    };

    const { data, error } = await supabase
      .from("institutional_offering")
      .insert(insertValue)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505" && attempt < maxRetries - 1) continue;
      throw new Error(`Failed to create institutional offering: ${error.message}`);
    }
    return data as InstitutionalOffering;
  }

  throw new Error("Failed to create institutional offering after maximum retries");
}

export async function getInstitutionalOffering(id: string): Promise<InstitutionalOffering> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) throw new NotFoundError("Institutional offering not found");
  return data as InstitutionalOffering;
}

export async function updateInstitutionalOffering(
  session: Session,
  id: string,
  input: UpdateInstitutionalOfferingInput,
): Promise<InstitutionalOffering> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const parsed = updateInstitutionalOfferingSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data: existing, error: fetchError } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (fetchError || !existing) throw new NotFoundError("Institutional offering not found");
  const offering = existing as InstitutionalOffering;

  await requireOrgMembership(session, offering.organisation_id);

  const updateValue: InstitutionalOfferingUpdate = {
    ...parsed,
    eligibility_criteria: parsed.eligibility_criteria
      ? (parsed.eligibility_criteria as unknown as InstitutionalOfferingUpdate["eligibility_criteria"])
      : undefined,
    geographic_availability: parsed.geographic_availability
      ? (parsed.geographic_availability as unknown as InstitutionalOfferingUpdate["geographic_availability"])
      : undefined,
    application_requirements: parsed.application_requirements
      ? (parsed.application_requirements as unknown as InstitutionalOfferingUpdate["application_requirements"])
      : undefined,
    insurance_coverage: parsed.insurance_coverage
      ? (parsed.insurance_coverage as unknown as InstitutionalOfferingUpdate["insurance_coverage"])
      : undefined,
    fees: parsed.fees
      ? (parsed.fees as unknown as InstitutionalOfferingUpdate["fees"])
      : undefined,
    attributes: parsed.attributes
      ? (parsed.attributes as unknown as InstitutionalOfferingUpdate["attributes"])
      : undefined,
  };

  const { data, error } = await supabase
    .from("institutional_offering")
    .update(updateValue)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data)
    throw new Error(`Failed to update institutional offering: ${error?.message ?? "unknown"}`);
  return data as InstitutionalOffering;
}

export async function publishInstitutionalOffering(
  session: Session,
  id: string,
): Promise<InstitutionalOffering> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Institutional offering not found");
  const offering = existing as InstitutionalOffering;
  await requireOrgMembership(session, offering.organisation_id);

  const { data: org } = await supabase
    .from("organisation")
    .select("verification_status")
    .eq("id", offering.organisation_id)
    .maybeSingle();

  if (!org || org.verification_status !== "verified") {
    throw new AuthorizationError(
      "Institution must be verified before publishing offerings. Submit verification documents first.",
      403,
    );
  }

  // Auto-approve: no admin moderation required. Paying the token is sufficient.
  const { error: updateError } = await supabase
    .from("institutional_offering")
    .update({
      status: "active",
      moderation_status: "approved",
      published_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (updateError)
    throw new Error(`Failed to publish institutional offering: ${updateError.message}`);

  const { data, error } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data)
    throw new Error(`Failed to fetch updated offering: ${error?.message ?? "unknown"}`);
  return data as InstitutionalOffering;
}

export async function getOfferingsForOrganisation(
  session: Session,
  organisationId: string,
): Promise<InstitutionalOffering[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  await requireOrgMembership(session, organisationId, 1);

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });

  if (error)
    throw new Error(`Failed to fetch offerings: ${error.message}`);
  return (data as InstitutionalOffering[] | null) ?? [];
}

export async function getMyInstitutionalOfferings(
  session: Session,
): Promise<{ organisation: { id: string; name: string } | null; offerings: InstitutionalOffering[] }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: memberships } = await supabase
    .from("organisation_member")
    .select("organisation_id, organisation!inner(id, name)")
    .eq("profile_id", session.profile.id)
    .eq("status", "active");

  if (!memberships || memberships.length === 0) {
    return { organisation: null, offerings: [] };
  }

  const firstMembership = memberships[0] as {
    organisation_id: string;
    organisation: { id: string; name: string };
  };
  const orgId = firstMembership.organisation_id;

  const { data: offerings, error } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("organisation_id", orgId)
    .order("created_at", { ascending: false });

  if (error)
    throw new Error(`Failed to fetch offerings: ${error.message}`);

  return {
    organisation: firstMembership.organisation,
    offerings: (offerings as InstitutionalOffering[] | null) ?? [],
  };
}

export async function archiveInstitutionalOffering(
  session: Session,
  id: string,
): Promise<InstitutionalOffering> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Institutional offering not found");
  const offering = existing as InstitutionalOffering;
  await requireOrgMembership(session, offering.organisation_id);

  const { error: rpcError } = await supabase.rpc(
    "transition_institutional_offering_status",
    {
      p_offering_id: id,
      p_new_status: "archived",
      p_actor: session.clerkUserId,
      p_reason: "Archived by organisation",
    },
  );

  if (rpcError)
    throw new Error(`Failed to archive institutional offering: ${rpcError.message}`);

  const { data, error } = await supabase
    .from("institutional_offering")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data)
    throw new Error(`Failed to fetch updated offering: ${error?.message ?? "unknown"}`);
  return data as InstitutionalOffering;
}

export async function listInstitutionalOfferings(
  filters: ListInstitutionalOfferingsQuery,
): Promise<{ data: InstitutionalOffering[]; total: number }> {
  const supabase = await getSupabasePublic();
  const offset = (filters.page - 1) * filters.limit;

  let query = supabase
    .from("institutional_offering")
    .select("*", { count: "exact" })
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .range(offset, offset + filters.limit - 1)
    .order("created_at", { ascending: false });

  if (filters.category_id) query = query.eq("category_id", filters.category_id);
  if (filters.offering_type) query = query.eq("offering_type", filters.offering_type);
  if (filters.organisation_id)
    query = query.eq("organisation_id", filters.organisation_id);
  if (filters.application_method)
    query = query.eq("application_method", filters.application_method);
  if (filters.search) query = query.ilike("title", `%${filters.search}%`);

  const { data, error, count } = await query;

  if (error) throw new Error(`Failed to list institutional offerings: ${error.message}`);
  return {
    data: (data as InstitutionalOffering[] | null) ?? [],
    total: count ?? 0,
  };
}