import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabasePublic } from "@/lib/supabase/public";
import type { ProfileOverview, ProfilePublic, ActivityLabel } from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

export async function getProfileOverview(
  session: Session,
  profileId: string,
  isOwner: boolean,
): Promise<ProfileOverview> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = isOwner ? await getSupabaseAuthenticated() : await getSupabasePublic();

  const [profileResult, activitiesResult, listingCountsResult] = await Promise.all([
    supabase
      .from("profile")
      .select("id, username, full_name, profile_image_url, profile_description, locality, county_id, phone_number, email, account_type, is_active, onboarding_completed, profile_completed, first_listing_onboarding_completed, created_at")
      .eq("id", profileId)
      .maybeSingle(),
    supabase
      .from("profile_activity")
      .select("activity")
      .eq("profile_id", profileId),
    supabase
      .from("listing")
      .select("publication_state, payment_state, moderation_status")
      .eq("seller_profile_id", profileId)
      .is("deleted_at", null),
  ]);

  const profile = profileResult.data as unknown as ProfileOverview | null;
  if (!profile) throw new NotFoundError("Profile not found");

  const activities = (activitiesResult.data as unknown as { activity: ActivityLabel }[] | null) ?? [];
  profile.activities = activities.map((a) => a.activity);

  const listings = listingCountsResult.data as unknown as { publication_state: string | null; payment_state: string | null; moderation_status: string | null }[] | null;
  const listingList = listings ?? [];
  profile.listingCounts = {
    total: listingList.length,
    published: listingList.filter((l) => l.publication_state === "published").length,
    draft: listingList.filter((l) => l.publication_state === "draft").length,
    expired: listingList.filter((l) => l.publication_state === "expired").length,
    rejected: listingList.filter((l) => l.moderation_status === "rejected").length,
  };

  if (isOwner) {
    const [creditResult, subscriptionResult, paymentResult] = await Promise.all([
      supabase
        .from("listing_credit")
        .select("credits_remaining")
        .eq("profile_id", profileId),
      supabase
        .from("subscription")
        .select("package, expires_at, status")
        .eq("profile_id", profileId)
        .eq("status", "active")
        .order("expires_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("payment")
        .select("status")
        .eq("profile_id", profileId),
    ]);

    const creditRows = creditResult.data as unknown as { credits_remaining: number }[] | null;
    profile.creditBalance = (creditRows ?? []).reduce((sum, c) => sum + c.credits_remaining, 0);

    const subscription = subscriptionResult.data as unknown as { package: string; expires_at: string; status: string } | null;
    profile.subscriptionStatus = subscription
      ? { plan: subscription.package, expiresAt: subscription.expires_at, isActive: true }
      : { plan: null, expiresAt: null, isActive: false };

    const payments = paymentResult.data as unknown as { status: string }[] | null;
    const paymentList = payments ?? [];
    profile.paymentStats = {
      total: paymentList.length,
      successful: paymentList.filter((p) => p.status === "successful").length,
      pending: paymentList.filter((p) => p.status === "pending").length,
      failed: paymentList.filter((p) => p.status === "failed").length,
    };
  }

  return profile;
}

export async function getPublicProfile(username: string): Promise<ProfilePublic> {
  const supabase = await getSupabasePublic();

  const profileResult = await supabase
    .from("profile_public")
    .select("id, username, full_name, profile_image_url, profile_description, locality, county_id, is_active, profile_completed, created_at")
    .eq("username", username)
    .maybeSingle();

  const profile = profileResult.data as unknown as ProfilePublic | null;
  if (!profile) throw new NotFoundError("Profile not found");

  const [activitiesResult, listingCountResult] = await Promise.all([
    supabase
      .from("profile_activity")
      .select("activity")
      .eq("profile_id", profile.id),
    supabase
      .from("listing")
      .select("id")
      .eq("seller_profile_id", profile.id)
      .eq("publication_state", "published"),
  ]);

  const activities = (activitiesResult.data as unknown as { activity: ActivityLabel }[] | null) ?? [];
  profile.activities = activities.map((a) => a.activity);
  profile.publicListingCount = listingCountResult.data?.length ?? 0;

  return profile;
}