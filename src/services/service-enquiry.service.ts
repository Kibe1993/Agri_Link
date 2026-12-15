import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createServiceEnquirySchema, respondToEnquirySchema } from "@/schemas/service-enquiry.schema";
import type { CreateServiceEnquiryInput, RespondToEnquiryInput } from "@/schemas/service-enquiry.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

type ServiceEnquiryInsert = Database["public"]["Tables"]["service_enquiry"]["Insert"];
type ServiceEnquiryUpdate = Database["public"]["Tables"]["service_enquiry"]["Update"];

export type ServiceEnquiry = {
  id: string;
  service_offering_id: string;
  enquirer_profile_id: string;
  message: string;
  contact_method: string;
  status: string;
  provider_response: string | null;
  responded_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function createEnquiry(
  session: Session,
  input: CreateServiceEnquiryInput,
): Promise<ServiceEnquiry> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = createServiceEnquirySchema.parse(input);

  const supabase = await getSupabaseServiceRole();

  const { data: offering } = await supabase
    .from("service_offering")
    .select("id, provider_profile_id, status")
    .eq("id", parsed.service_offering_id)
    .eq("status", "active")
    .maybeSingle();

  if (!offering) throw new NotFoundError("Service offering not found or not active");

  if ((offering as { provider_profile_id: string }).provider_profile_id === session.profile.id) {
    throw new AuthorizationError("Cannot enquire about your own service", 400);
  }

  const insertValue: ServiceEnquiryInsert = {
    service_offering_id: parsed.service_offering_id,
    enquirer_profile_id: session.profile.id,
    message: parsed.message,
    contact_method: parsed.contact_method,
    status: "pending",
  };

  const { data, error } = await supabase
    .from("service_enquiry")
    .insert(insertValue)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create enquiry: ${error?.message ?? "unknown"}`);
  return data as ServiceEnquiry;
}

export async function respondToEnquiry(
  session: Session,
  enquiryId: string,
  input: RespondToEnquiryInput,
): Promise<ServiceEnquiry> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = respondToEnquirySchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data: existing } = await supabase
    .from("service_enquiry")
    .select("*")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Enquiry not found");
  const enquiry = existing as ServiceEnquiry;

  const { data: offering } = await supabase
    .from("service_offering")
    .select("provider_profile_id")
    .eq("id", enquiry.service_offering_id)
    .maybeSingle();

  if (!offering) throw new NotFoundError("Service offering not found");
  if ((offering as { provider_profile_id: string }).provider_profile_id !== session.profile.id) {
    throw new AuthorizationError("Only the service provider can respond", 403);
  }

  if (enquiry.status !== "pending") {
    throw new AuthorizationError(`Cannot respond to enquiry with status: ${enquiry.status}`, 400);
  }

  const updateValue: ServiceEnquiryUpdate = {
    status: "responded",
    provider_response: parsed.provider_response,
    responded_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("service_enquiry")
    .update(updateValue)
    .eq("id", enquiryId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to respond to enquiry: ${error?.message ?? "unknown"}`);
  return data as ServiceEnquiry;
}

export async function closeEnquiry(
  session: Session,
  enquiryId: string,
): Promise<ServiceEnquiry> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("service_enquiry")
    .select("*")
    .eq("id", enquiryId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Enquiry not found");
  const enquiry = existing as ServiceEnquiry;

  const { data: offering } = await supabase
    .from("service_offering")
    .select("provider_profile_id")
    .eq("id", enquiry.service_offering_id)
    .maybeSingle();

  const isProvider = offering && (offering as { provider_profile_id: string }).provider_profile_id === session.profile.id;
  const isEnquirer = enquiry.enquirer_profile_id === session.profile.id;

  if (!isProvider && !isEnquirer) {
    throw new AuthorizationError("Only the provider or enquirer can close", 403);
  }

  if (enquiry.status === "closed") {
    throw new AuthorizationError("Enquiry is already closed", 400);
  }

  const updateValue: ServiceEnquiryUpdate = {
    status: "closed",
    closed_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("service_enquiry")
    .update(updateValue)
    .eq("id", enquiryId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to close enquiry: ${error?.message ?? "unknown"}`);
  return data as ServiceEnquiry;
}

export async function getEnquiriesForProvider(session: Session): Promise<ServiceEnquiry[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();

  const { data: offerings } = await supabase
    .from("service_offering")
    .select("id")
    .eq("provider_profile_id", session.profile.id);

  if (!offerings || offerings.length === 0) return [];

  const offeringIds = offerings.map((o) => (o as { id: string }).id);
  const { data } = await supabase
    .from("service_enquiry")
    .select("*")
    .in("service_offering_id", offeringIds)
    .order("created_at", { ascending: false });

  return (data as ServiceEnquiry[] | null) ?? [];
}

export async function getMyEnquiries(session: Session): Promise<ServiceEnquiry[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("service_enquiry")
    .select("*")
    .eq("enquirer_profile_id", session.profile.id)
    .order("created_at", { ascending: false });
  return (data as ServiceEnquiry[] | null) ?? [];
}