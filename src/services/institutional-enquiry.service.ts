import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createInstitutionalEnquirySchema, respondToInstitutionalEnquirySchema } from "@/schemas/institutional-enquiry.schema";
import type { CreateInstitutionalEnquiryInput, RespondToInstitutionalEnquiryInput } from "@/schemas/institutional-enquiry.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

type InstitutionalEnquiryInsert = Database["public"]["Tables"]["institutional_enquiry"]["Insert"];
type InstitutionalEnquiryUpdate = Database["public"]["Tables"]["institutional_enquiry"]["Update"];

export type InstitutionalEnquiry = {
  id: string;
  institutional_offering_id: string;
  enquirer_profile_id: string;
  message: string;
  contact_method: string;
  status: string;
  referred_at: string | null;
  provider_response: string | null;
  responded_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function createEnquiry(
  session: Session,
  input: CreateInstitutionalEnquiryInput,
): Promise<InstitutionalEnquiry> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = createInstitutionalEnquirySchema.parse(input);

  const supabase = await getSupabaseServiceRole();

  const { data: offering } = await supabase
    .from("institutional_offering")
    .select("id, organisation_id, status")
    .eq("id", parsed.institutional_offering_id)
    .eq("status", "active")
    .maybeSingle();

  if (!offering) throw new NotFoundError("Institutional offering not found or not active");

  const insertValue: InstitutionalEnquiryInsert = {
    institutional_offering_id: parsed.institutional_offering_id,
    enquirer_profile_id: session.profile.id,
    message: parsed.message,
    contact_method: parsed.contact_method,
    status: "pending",
  };

  const { data, error } = await supabase
    .from("institutional_enquiry")
    .insert(insertValue)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create enquiry: ${error?.message ?? "unknown"}`);
  return data as InstitutionalEnquiry;
}

export async function redirectToOfficialSite(
  session: Session,
  offeringId: string,
): Promise<{ externalUrl: string; enquiryId: string }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { data: offering } = await supabase
    .from("institutional_offering")
    .select("id, external_application_url, enquiry_method")
    .eq("id", offeringId)
    .eq("status", "active")
    .maybeSingle();

  if (!offering) throw new NotFoundError("Institutional offering not found");

  const off = offering as {
    id: string;
    external_application_url: string | null;
    enquiry_method: string | null;
  };

  if (!off.external_application_url) {
    throw new NotFoundError("This offering does not have an external application URL");
  }

  const enquiryInsert: InstitutionalEnquiryInsert = {
    institutional_offering_id: offeringId,
    enquirer_profile_id: session.profile.id,
    message: "Redirected to official application site",
    contact_method: "telephone",
    status: "closed",
    referred_at: new Date().toISOString(),
    closed_at: new Date().toISOString(),
  };

  const { data: enquiry, error } = await supabase
    .from("institutional_enquiry")
    .insert(enquiryInsert)
    .select("id")
    .single();

  if (error || !enquiry) throw new Error(`Failed to record referral: ${error?.message ?? "unknown"}`);

  return {
    externalUrl: off.external_application_url,
    enquiryId: enquiry.id,
  };
}

export async function respondToEnquiry(
  session: Session,
  enquiryId: string,
  input: RespondToInstitutionalEnquiryInput,
): Promise<InstitutionalEnquiry> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = respondToInstitutionalEnquirySchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data: existing } = await supabase
    .from("institutional_enquiry")
    .select("*")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Enquiry not found");
  const enquiry = existing as InstitutionalEnquiry;

  const { data: offering } = await supabase
    .from("institutional_offering")
    .select("organisation_id, created_by")
    .eq("id", enquiry.institutional_offering_id)
    .maybeSingle();

  if (!offering) throw new NotFoundError("Institutional offering not found");

  const off = offering as { organisation_id: string | null; created_by: string | null };
  const isCreator = off.created_by === session.profile.id;

  let isOrgMember = false;
  if (off.organisation_id) {
    const { data: membership } = await supabase
      .from("organisation_member")
      .select("id")
      .eq("organisation_id", off.organisation_id)
      .eq("profile_id", session.profile.id)
      .eq("status", "active")
      .maybeSingle();
    isOrgMember = membership !== null;
  }

  if (!isCreator && !isOrgMember) {
    throw new AuthorizationError("Only institution members can respond", 403);
  }

  if (enquiry.status !== "pending") {
    throw new AuthorizationError(`Cannot respond to enquiry with status: ${enquiry.status}`, 400);
  }

  const updateValue: InstitutionalEnquiryUpdate = {
    status: "responded",
    provider_response: parsed.provider_response,
    responded_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("institutional_enquiry")
    .update(updateValue)
    .eq("id", enquiryId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to respond: ${error?.message ?? "unknown"}`);
  return data as InstitutionalEnquiry;
}

export async function closeEnquiry(
  session: Session,
  enquiryId: string,
): Promise<InstitutionalEnquiry> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("institutional_enquiry")
    .select("*")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Enquiry not found");
  const enquiry = existing as InstitutionalEnquiry;

  const isEnquirer = enquiry.enquirer_profile_id === session.profile.id;
  if (!isEnquirer) {
    const { data: offering } = await supabase
      .from("institutional_offering")
      .select("organisation_id, created_by")
      .eq("id", enquiry.institutional_offering_id)
      .maybeSingle();

    const off = offering as { organisation_id: string | null; created_by: string | null } | null;
    if (!off || (off.created_by !== session.profile.id && off.organisation_id)) {
      const { data: membership } = await supabase
        .from("organisation_member")
        .select("id")
        .eq("organisation_id", off?.organisation_id ?? "")
        .eq("profile_id", session.profile.id)
        .eq("status", "active")
        .maybeSingle();
      if (!membership) throw new AuthorizationError("Only the enquirer or institution can close", 403);
    }
  }

  if (enquiry.status === "closed") throw new AuthorizationError("Already closed", 400);

  const updateValue: InstitutionalEnquiryUpdate = {
    status: "closed",
    closed_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("institutional_enquiry")
    .update(updateValue)
    .eq("id", enquiryId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to close: ${error?.message ?? "unknown"}`);
  return data as InstitutionalEnquiry;
}

export async function getEnquiriesForInstitution(session: Session, orgId: string): Promise<InstitutionalEnquiry[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: offerings } = await supabase
    .from("institutional_offering")
    .select("id")
    .eq("organisation_id", orgId);

  if (!offerings || offerings.length === 0) return [];

  const offeringIds = offerings.map((o) => (o as { id: string }).id);
  const { data } = await supabase
    .from("institutional_enquiry")
    .select("*")
    .in("institutional_offering_id", offeringIds)
    .order("created_at", { ascending: false });

  return (data as InstitutionalEnquiry[] | null) ?? [];
}

export async function getMyInstitutionalEnquiries(session: Session): Promise<InstitutionalEnquiry[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("institutional_enquiry")
    .select("*")
    .eq("enquirer_profile_id", session.profile.id)
    .order("created_at", { ascending: false });
  return (data as InstitutionalEnquiry[] | null) ?? [];
}