import { getSupabaseServiceRole } from "@/lib/supabase/service-role";

import { addCapability } from "@/services/capability.service";
import { ensureProfileUsername } from "@/services/profile.service";

import { simplifiedOnboardingSchema, listingContextOnboardingSchema } from "@/schemas/unified-profile.schema";
import type { SimplifiedOnboardingInput, ListingContextOnboardingInput } from "@/schemas/unified-profile.schema";
import type { Capability } from "@/types/auth.types";
import type { ProgressiveOnboardingInput } from "@/schemas/onboarding.schema";
import type { Database } from "@/types/database.types";

type ProfileUpdate = Database["public"]["Tables"]["profile"]["Update"];
type BusinessProfileInsert = Database["public"]["Tables"]["business_profile"]["Insert"];

export async function completeProgressiveOnboarding(
  profileId: string,
  input: ProgressiveOnboardingInput,
): Promise<{ dashboardRoute: string }> {
  const supabase = await getSupabaseServiceRole();

  const profileUpdate: ProfileUpdate = {
    full_name: input.full_name,
    phone_number: input.phone_number,
    email: input.email ?? null,
    county_id: input.county_id,
    locality: input.locality ?? null,
    account_type: input.account_type,
    onboarding_completed: true,
  };

  const { error: profileError } = await supabase
    .from("profile")
    .update(profileUpdate)
    .eq("id", profileId);

  if (profileError) throw new Error(`Failed to update profile: ${profileError.message}`);

  if (input.business) {
    const businessInsert: BusinessProfileInsert = {
      profile_id: profileId,
      business_name: input.business.business_name,
      business_type: input.business.business_type ?? null,
      business_phone: input.business.business_phone,
      business_email: input.business.business_email,
      business_location: input.business.business_location ?? null,
      business_description: input.business.business_description ?? null,
    };

    const { error: businessError } = await supabase
      .from("business_profile")
      .upsert(businessInsert, { onConflict: "profile_id" });

    if (businessError) throw new Error(`Failed to save business profile: ${businessError.message}`);
  }

  for (const capability of input.capabilities) {
    await addCapability(profileId, capability);
  }

  return {
    dashboardRoute: "/profile",
  };
}

export async function addCapabilityOnboarding(
  profileId: string,
  capability: Capability,
): Promise<void> {
  await addCapability(profileId, capability);
}
export async function completeSimplifiedOnboarding(
  clerkUserId: string,
  input: SimplifiedOnboardingInput,
): Promise<{ profileId: string }> {
  const tag = "[onboarding.service]";
  console.log(`${tag} completeSimplifiedOnboarding start — clerkUserId=${clerkUserId}`);

  const parsed = simplifiedOnboardingSchema.parse(input);
  console.log(`${tag} schema parsed ok — full_name="${parsed.full_name}"`);

  const serviceClient = await getSupabaseServiceRole();
  console.log(`${tag} service client acquired`);

  const { data: profile, error: profileError } = await serviceClient
    .from("profile")
    .select("id")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();

  if (profileError) {
    console.error(`${tag} profile lookup ERROR —`, profileError);
    throw new Error(`Profile not found: ${profileError.message}`);
  }
  if (!profile) {
    console.error(`${tag} profile lookup — no profile row for clerk_user_id=${clerkUserId}`);
    throw new Error(`Profile not found: no profile row for this clerk_user_id`);
  }

  const profileId = (profile as { id: string }).id;
  console.log(`${tag} profile found — profileId=${profileId}`);

  const profileUpdate: ProfileUpdate = {
    full_name: parsed.full_name,
    profile_image_url: parsed.profile_image_url ?? null,
    phone_number: parsed.phone_number ?? null,
    locality: parsed.locality ?? null,
    profile_description: parsed.profile_description ?? null,
    onboarding_completed: true,
  };

  const { error: updateError } = await serviceClient
    .from("profile")
    .update(profileUpdate)
    .eq("id", profileId);

  if (updateError) {
    console.error(`${tag} profile update ERROR —`, updateError);
    throw new Error(`Failed to update profile: ${updateError.message}`);
  }
  console.log(`${tag} profile updated ok`);

  const generatedUsername = await ensureProfileUsername(profileId, clerkUserId, parsed.full_name);
  if (generatedUsername) {
    console.log(`${tag} username generated — ${generatedUsername}`);
  }

  console.log(`${tag} completeSimplifiedOnboarding done — profileId=${profileId}`);
  return { profileId };
}
export async function completeListingContextOnboarding(
  clerkUserId: string,
  input: ListingContextOnboardingInput,
): Promise<{ profileId: string }> {
  const tag = "[onboarding.service]";
  console.log(`${tag} completeListingContextOnboarding start — clerkUserId=${clerkUserId}`);

  const parsed = listingContextOnboardingSchema.parse(input);
  console.log(`${tag} schema parsed ok — county_id=${parsed.county_id}, activities=${JSON.stringify(parsed.activities)}`);

  const serviceClient = await getSupabaseServiceRole();

  const { data: profile, error: profileError } = await serviceClient
    .from("profile")
    .select("id")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();

  if (profileError || !profile) {
    throw new Error(`Profile not found: ${profileError?.message ?? "unknown"}`);
  }

  const profileId = (profile as { id: string }).id;
  console.log(`${tag} profile found — profileId=${profileId}`);

  const { error: updateError } = await serviceClient
    .from("profile")
    .update({
      county_id: parsed.county_id,
      geo_entity_id: parsed.geo_entity_id ?? null,
      locality: parsed.locality ?? null,
      commercial_onboarding_completed: true,
    })
    .eq("id", profileId);

  if (updateError) {
    console.error(`${tag} profile update ERROR —`, updateError);
    throw new Error(`Failed to update profile: ${updateError.message}`);
  }
  console.log(`${tag} commercial context updated ok`);

  const activityRows = parsed.activities.map((activity) => ({
    profile_id: profileId,
    activity,
  }));

  const { error: activityError } = await serviceClient
    .from("profile_activity")
    .upsert(activityRows, { onConflict: "profile_id,activity" });

  if (activityError) {
    console.error(`${tag} activity upsert ERROR —`, activityError);
    throw new Error(`Failed to save activities: ${activityError.message}`);
  }
  console.log(`${tag} activities upserted ok (${activityRows.length} rows)`);

  console.log(`${tag} completeListingContextOnboarding done — profileId=${profileId}`);
  return { profileId };
}