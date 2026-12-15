import { createHash, randomBytes } from "node:crypto";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createInvitationSchema, acceptInvitationSchema } from "@/schemas/organisation-invitation.schema";
import type { CreateInvitationInput } from "@/schemas/organisation-invitation.schema";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Database } from "@/types/database.types";

type InvitationRow = Database["public"]["Tables"]["organisation_invitation"]["Row"];
type InvitationInsert = Database["public"]["Tables"]["organisation_invitation"]["Insert"];
type OrgMemberInsert = Database["public"]["Tables"]["organisation_member"]["Insert"];

export type OrganisationInvitation = InvitationRow;

const ROLE_HIERARCHY: Record<string, number> = {
  owner: 5,
  administrator: 4,
  manager: 3,
  listing_manager: 2,
  authorised_representative: 2,
  staff_member: 1,
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

async function getCallerRole(
  session: Session,
  organisationId: string,
): Promise<string> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("organisation_member")
    .select("role,status")
    .eq("organisation_id", organisationId)
    .eq("profile_id", session.profile.id)
    .maybeSingle();
  if (error) throw new Error(`Failed to check membership: ${error.message}`);
  if (!data || data.status !== "active") {
    throw new AuthorizationError("You are not an active member of this organisation", 403);
  }
  return data.role as string;
}

export async function createInvitation(
  session: Session,
  input: CreateInvitationInput,
): Promise<{ invitation: InvitationRow; token: string }> {
  const parsed = createInvitationSchema.parse(input);
  const callerRole = await getCallerRole(session, parsed.organisation_id);

  if ((ROLE_HIERARCHY[parsed.role] ?? 0) >= (ROLE_HIERARCHY[callerRole] ?? 0)) {
    throw new AuthorizationError("Cannot invite a member with equal or higher role than your own", 403);
  }

  const token = generateToken();
  const tokenHash = hashToken(token);

  const supabase = await getSupabaseServiceRole();
  const insertValue: InvitationInsert = {
    organisation_id: parsed.organisation_id,
    invited_by: session.profile!.id,
    invitee_email: parsed.invitee_email ?? null,
    invitee_profile_id: parsed.invitee_profile_id ?? null,
    role: parsed.role,
    token_hash: tokenHash,
    expires_at: parsed.expires_at,
  };

  const { data, error } = await supabase
    .from("organisation_invitation")
    .insert(insertValue)
    .select("*")
    .single();
  if (error) throw new Error(`Failed to create invitation: ${error.message}`);

  return { invitation: data as InvitationRow, token };
}

export async function acceptInvitation(
  session: Session,
  token: string,
): Promise<void> {
  const parsed = acceptInvitationSchema.parse({ token });
  if (!session.profile) throw new AuthorizationError("Profile required", 401);

  const tokenHash = hashToken(parsed.token);
  const supabase = await getSupabaseServiceRole();

  const { data: invitation, error: inviteError } = await supabase
    .from("organisation_invitation")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (inviteError || !invitation) throw new NotFoundError("Invitation not found");
  const inv = invitation as InvitationRow;

  if (inv.status !== "pending") {
    throw new AuthorizationError("Invitation is no longer pending", 403);
  }
  if (inv.accepted_at !== null) {
    throw new AuthorizationError("Invitation has already been accepted", 403);
  }
  if (new Date(inv.expires_at).getTime() <= Date.now()) {
    throw new AuthorizationError("Invitation has expired", 403);
  }

  if (inv.invitee_profile_id && inv.invitee_profile_id !== session.profile.id) {
    throw new AuthorizationError("This invitation is for a different user", 403);
  }
  if (inv.invitee_email && session.profile.email && inv.invitee_email !== session.profile.email) {
    throw new AuthorizationError("This invitation is for a different email address", 403);
  }

  const now = new Date().toISOString();
  const { error: acceptError } = await supabase
    .from("organisation_invitation")
    .update({
      status: "accepted",
      accepted_at: now,
      accepted_by_profile_id: session.profile.id,
    })
    .eq("id", inv.id);
  if (acceptError) throw new Error(`Failed to accept invitation: ${acceptError.message}`);

  const memberInsert: OrgMemberInsert = {
    organisation_id: inv.organisation_id,
    profile_id: session.profile.id,
    role: inv.role,
    status: "active",
    joined_at: now,
  };
  const { error: memberError } = await supabase
    .from("organisation_member")
    .upsert(memberInsert, { onConflict: "organisation_id,profile_id" });
  if (memberError) throw new Error(`Failed to create membership: ${memberError.message}`);
}

export async function cancelInvitation(
  session: Session,
  invitationId: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: inv, error } = await supabase
    .from("organisation_invitation")
    .select("organisation_id,invited_by,status")
    .eq("id", invitationId)
    .maybeSingle();
  if (error || !inv) throw new NotFoundError("Invitation not found");

  await getCallerRole(session, inv.organisation_id as string);

  if (inv.status !== "pending") {
    throw new AuthorizationError("Can only cancel pending invitations", 403);
  }

  const { error: cancelError } = await supabase
    .from("organisation_invitation")
    .update({ status: "cancelled" })
    .eq("id", invitationId);
  if (cancelError) throw new Error(`Failed to cancel invitation: ${cancelError.message}`);
}

export async function listInvitations(
  session: Session,
  organisationId: string,
): Promise<InvitationRow[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);
  const supabase = await getSupabaseServiceRole();

  const { data: member } = await supabase
    .from("organisation_member")
    .select("id")
    .eq("organisation_id", organisationId)
    .eq("profile_id", session.profile.id)
    .eq("status", "active")
    .maybeSingle();
  if (!member) throw new AuthorizationError("You are not a member of this organisation", 403);

  const { data, error } = await supabase
    .from("organisation_invitation")
    .select("*")
    .eq("organisation_id", organisationId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Failed to list invitations: ${error.message}`);
  return (data ?? []) as InvitationRow[];
}

export async function expireInvitations(): Promise<number> {
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("organisation_invitation")
    .update({ status: "expired" })
    .eq("status", "pending")
    .lt("expires_at", new Date().toISOString())
    .select("id");
  if (error) throw new Error(`Failed to expire invitations: ${error.message}`);
  return data?.length ?? 0;
}