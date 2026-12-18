import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabasePublic } from "@/lib/supabase/public";
import { onboardingSchema, profileUpdateSchema, businessProfileUpdateSchema } from "@/schemas/profile.schema";
import type { OnboardingInput, ProfileUpdateInput, BusinessProfileUpdateInput } from "@/schemas/profile.schema";
import { profileSettingsSchema } from "@/schemas/unified-profile.schema";
import type { ProfileSettingsInput } from "@/schemas/unified-profile.schema";
import type { Profile, BusinessProfile, UserCapability, County } from "@/types/auth.types";
import type { Database } from "@/types/database.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

type ProfileInsert = Database["public"]["Tables"]["profile"]["Insert"];
type ProfileUpdate = Database["public"]["Tables"]["profile"]["Update"];
type CapabilityInsert = Database["public"]["Tables"]["user_capability"]["Insert"];
type BusinessInsert = Database["public"]["Tables"]["business_profile"]["Insert"];

type ClerkUser = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email_addresses: Array<{ email_address: string }>;
  phone_numbers: Array<{ phone_number: string }>;
  image_url: string | null;
};

export async function upsertProfileFromClerk(clerkUser: ClerkUser): Promise<Profile> {
  const supabase = await getSupabaseServiceRole();
  const email = clerkUser.email_addresses[0]?.email_address ?? null;
  const phone = clerkUser.phone_numbers[0]?.phone_number ?? null;
  const fullName = [clerkUser.first_name, clerkUser.last_name].filter(Boolean).join(" ") || null;

  const insertValue: ProfileInsert = {
    clerk_user_id: clerkUser.id,
    email,
    phone_number: phone,
    full_name: fullName,
    profile_image_url: clerkUser.image_url,
  };

  const { data, error } = await supabase
    .from("profile")
    .upsert(insertValue, { onConflict: "clerk_user_id" })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to upsert profile: ${error?.message ?? "unknown"}`);
  return data as Profile;
}

export async function ensureProfileUsername(
  profileId: string,
  clerkUserId: string,
  fullName: string | null,
): Promise<string | null> {
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("profile")
    .select("username")
    .eq("id", profileId)
    .single();
  if (existing?.username) return existing.username;

  const baseSlug = (fullName ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const slug = baseSlug || `user-${clerkUserId.slice(-8)}`;

  let candidate = slug;
  let suffix = 2;
  for (;;) {
    const { data: collision } = await supabase
      .from("profile")
      .select("id")
      .eq("username", candidate)
      .neq("id", profileId)
      .maybeSingle();
    if (!collision) break;
    candidate = `${slug}-${suffix}`;
    suffix++;
  }

  const { error } = await supabase
    .from("profile")
    .update({ username: candidate })
    .eq("id", profileId);
  if (error) {
    console.error("[profile.service] ensureProfileUsername update failed —", error);
    return null;
  }
  return candidate;
}

export async function completeOnboarding(
  clerkUserId: string,
  input: OnboardingInput,
): Promise<Profile> {
  const parsed = onboardingSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const isBusiness = parsed.account_type === "business";
  if (isBusiness && !parsed.business) {
    throw new AuthorizationError("Business details are required for business accounts", 400);
  }

  const updateValue: ProfileUpdate = {
    full_name: parsed.full_name,
    phone_number: parsed.phone_number,
    email: parsed.email,
    county_id: parsed.county_id,
    locality: parsed.locality,
    account_type: parsed.account_type,
    profile_image_url: parsed.profile_image_url ?? null,

  };

  const { data: profileData, error: profileError } = await supabase
    .from("profile")
    .update(updateValue)
    .eq("clerk_user_id", clerkUserId)
    .select("*")
    .single();

  if (profileError || !profileData) {
    throw new Error(`Failed to update profile: ${profileError?.message ?? "unknown"}`);
  }
  const profile = profileData as Profile;

  const { data: existingCaps } = await supabase
    .from("user_capability")
    .select("capability")
    .eq("profile_id", profile.id);
  const existingSet = new Set((existingCaps ?? []).map((r) => r.capability));
  const newSet = new Set(parsed.capabilities);
  const toAdd = [...newSet].filter((c) => !existingSet.has(c));
  const toRemove = [...existingSet].filter((c) => !newSet.has(c));
  if (toRemove.length > 0) {
    await supabase
      .from("user_capability")
      .delete()
      .eq("profile_id", profile.id)
      .in("capability", toRemove);
  }
  if (toAdd.length > 0) {
    const capabilityRows: CapabilityInsert[] = toAdd.map((capability) => ({
      profile_id: profile.id,
      capability,
    }));
    const { error: capError } = await supabase.from("user_capability").insert(capabilityRows);
    if (capError) throw new Error(`Failed to set capabilities: ${capError.message}`);
  }

  if (isBusiness && parsed.business) {
    const businessValue: BusinessInsert = {
      profile_id: profile.id,
      business_name: parsed.business.business_name,
      business_description: parsed.business.business_description ?? null,
      business_phone: parsed.business.business_phone,
      business_email: parsed.business.business_email,
      business_location: parsed.business.business_location,
      business_type: parsed.business.business_type,
    };
    const { error: bizError } = await supabase
      .from("business_profile")
      .upsert(businessValue, { onConflict: "profile_id" });
    if (bizError) throw new Error(`Failed to save business profile: ${bizError.message}`);
  }

  const { error: completeError } = await supabase
    .from("profile")
    .update({ onboarding_completed: true })
    .eq("clerk_user_id", clerkUserId);

  if (completeError) {
    throw new Error(`Failed to complete onboarding: ${completeError.message}`);
  }

  return { ...profile, onboarding_completed: true };
}

export async function updateProfile(
  clerkUserId: string,
  input: ProfileUpdateInput,
): Promise<Profile> {
  const parsed = profileUpdateSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const updateValue: ProfileUpdate = parsed;

  const { data, error } = await supabase
    .from("profile")
    .update(updateValue)
    .eq("clerk_user_id", clerkUserId)
    .select("*")
    .single();

  if (error || !data) throw new NotFoundError("Profile not found");
  return data as Profile;
}

export async function updateBusinessProfile(
  profileId: string,
  input: BusinessProfileUpdateInput,
): Promise<BusinessProfile> {
  const parsed = businessProfileUpdateSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const businessValue: BusinessInsert = { profile_id: profileId, ...parsed };
  const { data, error } = await supabase
    .from("business_profile")
    .upsert(businessValue, { onConflict: "profile_id" })
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update business profile: ${error.message}`);
  return data as BusinessProfile;
}

export async function getProfileByClerkId(clerkUserId: string): Promise<Profile | null> {
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("profile")
    .select("*")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function getCapabilities(profileId: string): Promise<UserCapability[]> {
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("user_capability")
    .select("*")
    .eq("profile_id", profileId);
  return (data as UserCapability[] | null) ?? [];
}

export async function getBusinessProfile(profileId: string): Promise<BusinessProfile | null> {
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("business_profile")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();
  return (data as BusinessProfile | null) ?? null;
}

export async function getCounties(): Promise<County[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase.from("county").select("*").order("name");
  return (data as County[] | null) ?? [];
}
export async function updateProfileSettings(
  clerkUserId: string,
  input: ProfileSettingsInput,
): Promise<Profile> {
  const parsed = profileSettingsSchema.parse(input);
  const supabase = await getSupabaseAuthenticated();

  const updateValue: ProfileUpdate = {
    full_name: parsed.full_name,
    profile_image_url: parsed.profile_image_url ?? null,
    profile_description: parsed.profile_description ?? null,
    locality: parsed.locality ?? null,
    county_id: parsed.county_id ?? null,
    phone_number: parsed.phone_number ?? null,
    email: parsed.email ?? null,
    account_preferences: parsed.account_preferences as unknown as ProfileUpdate["account_preferences"],
  };

  if (parsed.username) {
    const { data: existing } = await supabase
      .from("profile")
      .select("id")
      .eq("username", parsed.username)
      .neq("clerk_user_id", clerkUserId)
      .maybeSingle();
    if (existing) throw new AuthorizationError("Username is already taken", 409);
    updateValue.username = parsed.username;
  }

  const { data, error } = await supabase
    .from("profile")
    .update(updateValue)
    .eq("clerk_user_id", clerkUserId)
    .select("*")
    .single();

  if (error || !data) throw new NotFoundError("Profile not found");
  return data as Profile;
}