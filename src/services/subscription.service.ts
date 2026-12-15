import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

type SubscriptionRow = Database["public"]["Tables"]["subscription"]["Row"];

export type Subscription = SubscriptionRow;

export async function getActiveSubscription(profileId: string): Promise<Subscription | null> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("subscription")
    .select("*")
    .eq("profile_id", profileId)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .order("remaining_listings", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Subscription | null) ?? null;
}

export async function getActiveOrganisationSubscription(organisationId: string): Promise<Subscription | null> {
  const supabase = await getSupabaseServiceRole();
  const { data } = await supabase
    .from("subscription")
    .select("*")
    .eq("organisation_id", organisationId)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .order("remaining_listings", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Subscription | null) ?? null;
}

export async function consumeSubscriptionListing(
  profileId: string,
): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();

  const { data: subscription } = await supabase
    .from("subscription")
    .select("id, remaining_listings")
    .eq("profile_id", profileId)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .gt("remaining_listings", 0)
    .order("remaining_listings", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) return false;

  const { error } = await supabase
    .from("subscription")
    .update({ remaining_listings: subscription.remaining_listings - 1 })
    .eq("id", subscription.id);

  if (error) return false;
  return true;
}

export async function consumeOrganisationSubscriptionListing(
  organisationId: string,
): Promise<boolean> {
  const supabase = await getSupabaseServiceRole();

  const { data: subscription } = await supabase
    .from("subscription")
    .select("id, remaining_listings")
    .eq("organisation_id", organisationId)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .gt("remaining_listings", 0)
    .order("remaining_listings", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!subscription) return false;

  const { error } = await supabase
    .from("subscription")
    .update({ remaining_listings: subscription.remaining_listings - 1 })
    .eq("id", subscription.id);

  if (error) return false;
  return true;
}

export async function hasFeature(
  profileId: string,
  feature: string,
): Promise<boolean> {
  const subscription = await getActiveSubscription(profileId);
  if (!subscription) return false;
  const features = subscription.features as Record<string, unknown> | null;
  return features != null && feature in features;
}

export async function checkAndConsumeSubscription(
  session: Session,
): Promise<boolean> {
  if (!session.profile) throw new AuthorizationError("Profile required", 401);

  const consumed = await consumeSubscriptionListing(session.profile.id);
  if (consumed) return true;

  const supabase = await getSupabaseServiceRole();
  const { data: memberships } = await supabase
    .from("organisation_member")
    .select("organisation_id")
    .eq("profile_id", session.profile.id)
    .eq("status", "active");

  if (memberships && memberships.length > 0) {
    for (const membership of memberships) {
      const orgConsumed = await consumeOrganisationSubscriptionListing(
        membership.organisation_id,
      );
      if (orgConsumed) return true;
    }
  }

  return false;
}