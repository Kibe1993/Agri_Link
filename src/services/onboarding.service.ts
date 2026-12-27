import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { clerkClient } from "@clerk/nextjs/server";

import { addCapability } from "@/services/capability.service";
import { ensureProfileUsername } from "@/services/profile.service";

import { simplifiedOnboardingSchema, listingContextOnboardingSchema } from "@/schemas/unified-profile.schema";
import type { SimplifiedOnboardingInput, ListingContextOnboardingInput } from "@/schemas/unified-profile.schema";
import type { Capability, Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";
import type { CreditRule } from "@/types/unified-profile.types";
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
  session: Session,
): Promise<{ profileId: string }> {
  const tag = "[onboarding.service]";
  console.log(`${tag} completeSimplifiedOnboarding start — clerkUserId=${clerkUserId}`);

  const parsed = simplifiedOnboardingSchema.parse(input);
  console.log(`${tag} schema parsed ok — first_name="${parsed.first_name}", last_name="${parsed.last_name}"`);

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

  const displayName = parsed.display_name ?? `${parsed.first_name} ${parsed.last_name}`;

  const profileUpdate: ProfileUpdate = {
    first_name: parsed.first_name,
    last_name: parsed.last_name,
    full_name: displayName,
    profile_image_url: parsed.profile_image_url,
    phone_number: parsed.phone_number,
    county_id: parsed.county_id,
    geo_entity_id: parsed.geo_entity_id ?? null,
    locality: parsed.locality ?? null,
    agricultural_operating_location: parsed.agricultural_operating_location ?? null,
    profile_description: parsed.profile_description ?? null,
    whatsapp_number: parsed.whatsapp_number ?? null,
    alternative_contact_number: parsed.alternative_contact_number ?? null,
    preferred_language: parsed.preferred_language ?? null,
    profile_completed: true,
    profile_completed_at: new Date().toISOString(),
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
  console.log(`${tag} profile updated ok — profile_completed=true`);

  // NF-02 fix: Sync profile_completed to Clerk publicMetadata so the mobile
  // onboarding gate (which reads from Clerk) can detect completion.
  try {
    const client = await clerkClient();
    await client.users.updateUser(clerkUserId, {
      publicMetadata: { profile_completed: true },
    });
  } catch (clerkError) {
    console.warn(
      `${tag} Failed to sync profile_completed to Clerk metadata:`,
      clerkError instanceof Error ? clerkError.message : "unknown error",
    );
  }

  const generatedUsername = await ensureProfileUsername(profileId, clerkUserId, displayName);
  if (generatedUsername) {
    console.log(`${tag} username generated — ${generatedUsername}`);
  }

  if (session.role && session.role !== "user") {
    console.log(`${tag} admin role preserved — clerkUserId=${clerkUserId}, role=${session.role}`);
  }

  console.log(`${tag} completeSimplifiedOnboarding done — profileId=${profileId}`);
  return { profileId };
}
export async function completeListingContextOnboarding(
  clerkUserId: string,
  input: ListingContextOnboardingInput,
  session: Session,
): Promise<{ profileId: string; creditRules: CreditRule[] }> {
  const tag = "[onboarding.service]";
  console.log(`${tag} completeListingContextOnboarding start — clerkUserId=${clerkUserId}`);

  const parsed = listingContextOnboardingSchema.parse(input);
  console.log(`${tag} schema parsed ok — activities=${JSON.stringify(parsed.activities)}, participation_mode=${parsed.participation_mode}`);

  const serviceClient = await getSupabaseServiceRole();

  const { data: profile, error: profileError } = await serviceClient
    .from("profile")
    .select("id, profile_completed")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();

  if (profileError || !profile) {
    throw new Error(`Profile not found: ${profileError?.message ?? "unknown"}`);
  }

  const profileId = (profile as { id: string; profile_completed: boolean }).id;
  const profileCompleted = (profile as { id: string; profile_completed: boolean }).profile_completed;
  console.log(`${tag} profile found — profileId=${profileId}, profile_completed=${profileCompleted}`);

  if (!profileCompleted) {
    throw new AuthorizationError("Complete your personal profile first", 400);
  }

  const { error: updateError } = await serviceClient
    .from("profile")
    .update({
      marketplace_participation_categories: parsed.activities,
      first_listing_onboarding_completed: true,
      first_listing_onboarding_at: new Date().toISOString(),
      commercial_onboarding_completed: true,
    })
    .eq("id", profileId);

  if (updateError) {
    console.error(`${tag} profile update ERROR —`, updateError);
    throw new Error(`Failed to update profile: ${updateError.message}`);
  }
  console.log(`${tag} marketplace participation saved ok`);

  // NF-02 fix: Sync first_listing_onboarding_completed to Clerk publicMetadata
  // so the mobile onboarding gate can detect completion.
  try {
    const client = await clerkClient();
    await client.users.updateUser(clerkUserId, {
      publicMetadata: { first_listing_onboarding_completed: true },
    });
  } catch (clerkError) {
    console.warn(
      `${tag} Failed to sync first_listing_onboarding_completed to Clerk metadata:`,
      clerkError instanceof Error ? clerkError.message : "unknown error",
    );
  }

  const { data: rpcData, error: rpcError } = await serviceClient
    .rpc("resolve_credit_rules", { p_participation_categories: parsed.activities });

  if (rpcError) {
    console.error(`${tag} resolve_credit_rules RPC ERROR —`, rpcError);
  }

  const creditRules: CreditRule[] = (rpcData as unknown as CreditRule[] | null) ?? [];
  console.log(`${tag} credit rules resolved — ${creditRules.length} rules`);

  if (session.role && session.role !== "user") {
    console.log(`${tag} admin role preserved — clerkUserId=${clerkUserId}, role=${session.role}`);
  }

  console.log(`${tag} completeListingContextOnboarding done — profileId=${profileId}`);
  return { profileId, creditRules };
}