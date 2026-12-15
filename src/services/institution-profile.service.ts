import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabasePublic } from "@/lib/supabase/public";
import { addCapability } from "@/services/capability.service";
import { createInstitutionSchema, updateInstitutionSchema } from "@/schemas/institution-profile.schema";
import type { CreateInstitutionInput, UpdateInstitutionInput } from "@/schemas/institution-profile.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Json } from "@/types/database.types";

type OrganisationInsert = Database["public"]["Tables"]["organisation"]["Insert"];
type OrganisationUpdate = Database["public"]["Tables"]["organisation"]["Update"];
type OrgMemberInsert = Database["public"]["Tables"]["organisation_member"]["Insert"];
type ProfileUpdate = Database["public"]["Tables"]["profile"]["Update"];

export type InstitutionProfile = {
  id: string;
  name: string;
  organisation_type: string;
  description: string | null;
  email: string | null;
  phone: string | null;
  location_text: string | null;
  website: string | null;
  logo_url: string | null;
  registration_number: string | null;
  verification_status: string;
  status: string;
  created_at: string;
  updated_at: string;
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

export async function createInstitution(
  session: Session,
  input: CreateInstitutionInput,
): Promise<{ organisationId: string }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = createInstitutionSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const profileId = session.profile.id;
  const slug = `${slugify(parsed.name)}-${profileId.slice(0, 8)}`;

  const orgInsert: OrganisationInsert = {
    name: parsed.name,
    slug,
    organisation_type: parsed.organisation_type,
    description: parsed.description ?? null,
    email: parsed.email ?? null,
    phone: parsed.phone ?? null,
    location_text: parsed.location_text ?? null,
    website: parsed.website ?? null,
    registration_number: parsed.registration_number ?? null,
    business_type: parsed.business_type ?? null,
    created_by: profileId,
    status: "active",
    verification_status: "unverified",
    metadata: {} as NonNullable<Json>,
  };

  const { data: orgData, error: orgError } = await supabase
    .from("organisation")
    .insert(orgInsert)
    .select("id")
    .single();

  if (orgError) throw new Error(`Failed to create institution: ${orgError.message}`);

  const memberInsert: OrgMemberInsert = {
    organisation_id: orgData.id,
    profile_id: profileId,
    role: "owner",
    invited_by: profileId,
    status: "active",
  };

  const { error: memberError } = await supabase
    .from("organisation_member")
    .insert(memberInsert);

  if (memberError) throw new Error(`Failed to create owner membership: ${memberError.message}`);

  const profileUpdate: ProfileUpdate = {
    organisation_id: orgData.id,
    account_type: "business",
    onboarding_completed: true,
  };

  const { error: profileError } = await supabase
    .from("profile")
    .update(profileUpdate)
    .eq("id", profileId);

  if (profileError) throw new Error(`Failed to link profile: ${profileError.message}`);

  await addCapability(profileId, "institution_representative");

  return { organisationId: orgData.id };
}

export async function updateInstitutionProfile(
  session: Session,
  orgId: string,
  input: UpdateInstitutionInput,
): Promise<InstitutionProfile> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = updateInstitutionSchema.parse(input);

  const supabase = await getSupabaseServiceRole();

  const { data: membership } = await supabase
    .from("organisation_member")
    .select("role")
    .eq("organisation_id", orgId)
    .eq("profile_id", session.profile.id)
    .eq("status", "active")
    .maybeSingle();

  if (!membership) throw new AuthorizationError("You are not a member of this institution", 403);

  const updateValue: OrganisationUpdate = {};
  if (parsed.name) updateValue.name = parsed.name;
  if (parsed.description !== undefined) updateValue.description = parsed.description ?? null;
  if (parsed.email !== undefined) updateValue.email = parsed.email ?? null;
  if (parsed.phone !== undefined) updateValue.phone = parsed.phone ?? null;
  if (parsed.location_text !== undefined) updateValue.location_text = parsed.location_text ?? null;
  if (parsed.website !== undefined) updateValue.website = parsed.website ?? null;
  if (parsed.registration_number !== undefined) updateValue.registration_number = parsed.registration_number ?? null;
  if (parsed.logo_url !== undefined) updateValue.logo_url = parsed.logo_url ?? null;

  const { data, error } = await supabase
    .from("organisation")
    .update(updateValue)
    .eq("id", orgId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update institution: ${error?.message ?? "unknown"}`);
  return data as InstitutionProfile;
}

export async function getInstitution(orgId: string): Promise<InstitutionProfile | null> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("organisation")
    .select("*")
    .eq("id", orgId)
    .eq("status", "active")
    .maybeSingle();
  return (data as InstitutionProfile | null) ?? null;
}

export async function getInstitutionsByType(
  orgType: Database["public"]["Enums"]["organisation_type_enum"],
): Promise<InstitutionProfile[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("organisation")
    .select("*")
    .eq("organisation_type", orgType)
    .eq("status", "active")
    .order("name");
  return (data as InstitutionProfile[] | null) ?? [];
}

export async function isInstitutionMember(profileId: string, orgId: string): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("organisation_member")
    .select("id")
    .eq("organisation_id", orgId)
    .eq("profile_id", profileId)
    .eq("status", "active")
    .maybeSingle();
  return data !== null;
}

export async function requireInstitutionMember(session: Session, orgId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const isMember = await isInstitutionMember(session.profile.id, orgId);
  if (!isMember) throw new AuthorizationError("Institution membership required", 403);
}
export async function getMyInstitution(
  profileId: string,
): Promise<InstitutionProfile | null> {
  const supabase = await getSupabaseServiceRole();
  const { data: membership } = await supabase
    .from("organisation_member")
    .select("organisation_id")
    .eq("profile_id", profileId)
    .eq("status", "active")
    .order("joined_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!membership) return null;
  return getInstitution(membership.organisation_id);
}