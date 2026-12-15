import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { addCapability } from "@/services/capability.service";
import { getDashboardRoute } from "@/lib/routes";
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
    dashboardRoute: getDashboardRoute(input.capabilities as Capability[]),
  };
}

export async function addCapabilityOnboarding(
  profileId: string,
  capability: Capability,
): Promise<void> {
  await addCapability(profileId, capability);
}