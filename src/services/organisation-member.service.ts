import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { organisationRoleSchema } from "@/schemas/organisation-member.schema";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Database } from "@/types/database.types";

type OrgMemberRow = Database["public"]["Tables"]["organisation_member"]["Row"];
type OrgMemberInsert = Database["public"]["Tables"]["organisation_member"]["Insert"];
type OrgMemberUpdate = Database["public"]["Tables"]["organisation_member"]["Update"];

export type OrganisationMember = OrgMemberRow;

const ROLE_HIERARCHY: Record<string, number> = {
  owner: 5,
  administrator: 4,
  manager: 3,
  listing_manager: 2,
  authorised_representative: 2,
  staff_member: 1,
};

async function getMember(
  organisationId: string,
  profileId: string,
): Promise<OrgMemberRow | null> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("organisation_member")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("profile_id", profileId)
    .maybeSingle();
  if (error) throw new Error(`Failed to get member: ${error.message}`);
  return data as OrgMemberRow | null;
}

async function requireOrgAdmin(
  session: Session,
  organisationId: string,
): Promise<OrgMemberRow> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const member = await getMember(organisationId, session.profile.id);
  if (!member || member.status !== "active") {
    throw new AuthorizationError("You do not have permission to manage this organisation", 403);
  }
  if (member.role !== "owner" && member.role !== "administrator") {
    throw new AuthorizationError("Only owners and administrators can manage members", 403);
  }
  return member;
}

async function requireOrgMember(
  session: Session,
  organisationId: string,
): Promise<OrgMemberRow> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const member = await getMember(organisationId, session.profile.id);
  if (!member || member.status !== "active") {
    throw new AuthorizationError("You do not belong to this organisation", 403);
  }
  return member;
}

export async function addMember(
  session: Session,
  organisationId: string,
  profileId: string,
  role: string,
): Promise<OrganisationMember> {
  const parsedRole = organisationRoleSchema.parse(role);
  const admin = await requireOrgAdmin(session, organisationId);

  if (parsedRole === "owner") {
    throw new AuthorizationError("Cannot add an owner directly. Use transferOwnership instead.", 403);
  }
  if ((ROLE_HIERARCHY[parsedRole] ?? 0) >= (ROLE_HIERARCHY[admin.role] ?? 0)) {
    throw new AuthorizationError("Cannot add a member with equal or higher role than your own", 403);
  }

  const supabase = await getSupabaseServiceRole();
  const insertValue: OrgMemberInsert = {
    organisation_id: organisationId,
    profile_id: profileId,
    role: parsedRole,
    status: "active",
    joined_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from("organisation_member")
    .upsert(insertValue, { onConflict: "organisation_id,profile_id" })
    .select("*")
    .single();
  if (error) throw new Error(`Failed to add member: ${error.message}`);
  return data as OrganisationMember;
}

export async function updateMemberRole(
  session: Session,
  organisationId: string,
  profileId: string,
  newRole: string,
): Promise<OrganisationMember> {
  const parsedRole = organisationRoleSchema.parse(newRole);
  const admin = await requireOrgAdmin(session, organisationId);

  const target = await getMember(organisationId, profileId);
  if (!target) throw new NotFoundError("Member not found");
  if (target.role === "owner") {
    throw new AuthorizationError("Cannot change owner role. Use transferOwnership instead.", 403);
  }
  if ((ROLE_HIERARCHY[parsedRole] ?? 0) >= (ROLE_HIERARCHY[admin.role] ?? 0)) {
    throw new AuthorizationError("Cannot assign a role equal or higher than your own", 403);
  }

  const supabase = await getSupabaseServiceRole();
  const updateValue: OrgMemberUpdate = { role: parsedRole };
  const { data, error } = await supabase
    .from("organisation_member")
    .update(updateValue)
    .eq("id", target.id)
    .select("*")
    .single();
  if (error) throw new Error(`Failed to update member role: ${error.message}`);
  return data as OrganisationMember;
}

export async function removeMember(
  session: Session,
  organisationId: string,
  profileId: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);

  const isSelfRemoval = session.profile.id === profileId;
  const target = await getMember(organisationId, profileId);
  if (!target) throw new NotFoundError("Member not found");

  if (target.role === "owner" && isSelfRemoval) {
    throw new AuthorizationError("Owner cannot leave. Transfer ownership first.", 403);
  }

  if (!isSelfRemoval) {
    await requireOrgAdmin(session, organisationId);
  }

  const supabase = await getSupabaseServiceRole();
  const { error } = await supabase
    .from("organisation_member")
    .update({ status: "removed", removed_at: new Date().toISOString() })
    .eq("id", target.id);
  if (error) throw new Error(`Failed to remove member: ${error.message}`);
}

export async function transferOwnership(
  session: Session,
  organisationId: string,
  newOwnerId: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const currentOwner = await getMember(organisationId, session.profile.id);
  if (!currentOwner || currentOwner.role !== "owner" || currentOwner.status !== "active") {
    throw new AuthorizationError("Only the current owner can transfer ownership", 403);
  }

  const newOwner = await getMember(organisationId, newOwnerId);
  if (!newOwner || newOwner.status !== "active") {
    throw new NotFoundError("New owner must be an active member");
  }

  const supabase = await getSupabaseServiceRole();
  const { error: demoteError } = await supabase
    .from("organisation_member")
    .update({ role: "administrator" })
    .eq("id", currentOwner.id);
  if (demoteError) throw new Error(`Failed to demote current owner: ${demoteError.message}`);

  const { error: promoteError } = await supabase
    .from("organisation_member")
    .update({ role: "owner" })
    .eq("id", newOwner.id);
  if (promoteError) throw new Error(`Failed to promote new owner: ${promoteError.message}`);
}

export async function listMembers(
  session: Session,
  organisationId: string,
): Promise<OrganisationMember[]> {
  await requireOrgMember(session, organisationId);
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("organisation_member")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("status", "active")
    .order("joined_at", { ascending: true });
  if (error) throw new Error(`Failed to list members: ${error.message}`);
  return (data ?? []) as OrganisationMember[];
}

export async function leaveOrganisation(
  session: Session,
  organisationId: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  await removeMember(session, organisationId, session.profile.id);
}