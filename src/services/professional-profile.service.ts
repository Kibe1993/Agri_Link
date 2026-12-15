import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabasePublic } from "@/lib/supabase/public";
import { addCapability } from "@/services/capability.service";
import { professionalProfileSchema } from "@/schemas/professional-profile.schema";
import type { ProfessionalProfileInput } from "@/schemas/professional-profile.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Json } from "@/types/database.types";

type ProfileUpdate = Database["public"]["Tables"]["profile"]["Update"];

export type ProfessionalProfile = {
  profile_id: string;
  full_name: string | null;
  phone_number: string | null;
  email: string | null;
  county_id: string | null;
  locality: string | null;
  specialisation: string | null;
  qualifications: string | null;
  certifications: string | null;
  registration_number: string | null;
  years_of_experience: number | null;
  service_coverage_areas: string[];
  bio: string | null;
  verification_status: string;
  profile_image_url: string | null;
};

export async function onboardProfessional(
  session: Session,
  input: ProfessionalProfileInput,
): Promise<{ profileId: string }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = professionalProfileSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const profileId = session.profile.id;

  const profileUpdate: ProfileUpdate = {
    full_name: parsed.full_name,
    phone_number: parsed.phone_number,
    email: parsed.email ?? null,
    county_id: parsed.county_id,
    locality: parsed.locality ?? null,
    account_type: "service_provider",
    onboarding_completed: true,
  };

  const { error: profileError } = await supabase
    .from("profile")
    .update(profileUpdate)
    .eq("id", profileId);

  if (profileError) throw new Error(`Failed to update profile: ${profileError.message}`);

  const metadata = {
    specialisation: parsed.specialisation,
    qualifications: parsed.qualifications ?? null,
    certifications: parsed.certifications ?? null,
    registration_number: parsed.registration_number ?? null,
    years_of_experience: parsed.years_of_experience ?? null,
    service_coverage_areas: parsed.service_coverage_areas ?? [],
    bio: parsed.bio ?? null,
  };

  const { data: existing } = await supabase
    .from("business_profile")
    .select("id")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("business_profile")
      .update({
        business_name: parsed.specialisation,
        business_description: parsed.bio ?? null,
        business_phone: parsed.phone_number,
        business_email: parsed.email ?? null,
        business_location: parsed.locality ?? null,
        business_type: "professional_practice",
      })
      .eq("profile_id", profileId);
    if (error) throw new Error(`Failed to update business profile: ${error.message}`);
  } else {
    const { error } = await supabase
      .from("business_profile")
      .insert({
        profile_id: profileId,
        business_name: parsed.specialisation,
        business_description: parsed.bio ?? null,
        business_phone: parsed.phone_number,
        business_email: parsed.email ?? null,
        business_location: parsed.locality ?? null,
        business_type: "professional_practice",
        verification_status: "unverified",
      });
    if (error) throw new Error(`Failed to create business profile: ${error.message}`);
  }

  await addCapability(profileId, "service_provider");

  return { profileId };
}

export async function updateProfessionalProfile(
  session: Session,
  input: Partial<ProfessionalProfileInput>,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const profileUpdate: ProfileUpdate = {};
  if (input.full_name) profileUpdate.full_name = input.full_name;
  if (input.phone_number) profileUpdate.phone_number = input.phone_number;
  if (input.email !== undefined) profileUpdate.email = input.email ?? null;
  if (input.county_id) profileUpdate.county_id = input.county_id;
  if (input.locality !== undefined) profileUpdate.locality = input.locality ?? null;

  if (Object.keys(profileUpdate).length > 0) {
    const { error } = await supabase
      .from("profile")
      .update(profileUpdate)
      .eq("id", session.profile.id);
    if (error) throw new Error(`Failed to update profile: ${error.message}`);
  }

  const businessUpdate: Database["public"]["Tables"]["business_profile"]["Update"] = {};
  if (input.specialisation) businessUpdate.business_name = input.specialisation;
  if (input.bio !== undefined) businessUpdate.business_description = input.bio ?? null;
  if (input.phone_number) businessUpdate.business_phone = input.phone_number;
  if (input.email !== undefined) businessUpdate.business_email = input.email ?? null;
  if (input.locality !== undefined) businessUpdate.business_location = input.locality ?? null;

  if (Object.keys(businessUpdate).length > 0) {
    const { error } = await supabase
      .from("business_profile")
      .update(businessUpdate)
      .eq("profile_id", session.profile.id);
    if (error) throw new Error(`Failed to update business profile: ${error.message}`);
  }
}

export async function getProfessionalProfile(profileId: string): Promise<ProfessionalProfile | null> {
  const supabase = await getSupabasePublic();

  const { data: profile } = await supabase
    .from("profile")
    .select("id, full_name, phone_number, email, county_id, locality, profile_image_url, is_active")
    .eq("id", profileId)
    .eq("is_active", true)
    .maybeSingle();

  if (!profile) return null;

  const { data: business } = await supabase
    .from("business_profile")
    .select("business_name, business_description, business_phone, business_email, business_location, business_type, verification_status")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (!business) return null;

  const { data: capabilities } = await supabase
    .from("user_capability")
    .select("id")
    .eq("profile_id", profileId)
    .eq("capability", "service_provider")
    .maybeSingle();

  if (!capabilities) return null;

  return {
    profile_id: profileId,
    full_name: profile.full_name,
    phone_number: profile.phone_number,
    email: profile.email,
    county_id: profile.county_id,
    locality: profile.locality,
    specialisation: business.business_name,
    qualifications: null,
    certifications: null,
    registration_number: null,
    years_of_experience: null,
    service_coverage_areas: [],
    bio: business.business_description,
    verification_status: business.verification_status,
    profile_image_url: profile.profile_image_url,
  };
}

export async function isProfessional(profileId: string): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("user_capability")
    .select("id")
    .eq("profile_id", profileId)
    .eq("capability", "service_provider")
    .maybeSingle();
  return data !== null;
}

export async function requireProfessional(session: Session): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const has = await isProfessional(session.profile.id);
  if (!has) throw new AuthorizationError("Service provider capability required", 403);
}