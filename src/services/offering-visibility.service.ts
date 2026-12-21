import { getSupabasePublic } from "@/lib/supabase/public";
import { NotFoundError } from "@/types/auth.types";
import type { OfferingTargetRef, OfferingCategory } from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP } from "@/types/interaction.types";

export type OfferingVisibilityResult = {
  ownerProfileId: string | null;
  targetCategory: Database["public"]["Enums"]["target_category_enum"];
};

import type { Database } from "@/types/database.types";

const LISTING_VISIBILITY_FILTER = {
  status: "active" as const,
  moderation_status: "approved" as const,
};

export async function resolveVisibleOfferingOwner(
  ref: OfferingTargetRef,
): Promise<OfferingVisibilityResult | null> {
  const supabase = await getSupabasePublic();
  const targetCategory = TARGET_CATEGORY_MAP[ref.category];

  if (ref.category === "listings") {
    const { data } = await supabase
      .from("listing")
      .select("id, seller_profile_id, status, moderation_status, expires_at, deleted_at")
      .eq("id", ref.offeringId)
      .maybeSingle();

    if (!data) return null;
    if (data.status !== "active") return null;
    if (data.moderation_status !== "approved") return null;
    if (data.deleted_at !== null) return null;
    if (data.expires_at && new Date(data.expires_at) <= new Date()) return null;

    return { ownerProfileId: data.seller_profile_id, targetCategory };
  }

  if (ref.category === "services") {
    const { data } = await supabase
      .from("service_offering")
      .select("id, provider_profile_id, status, moderation_status, expires_at")
      .eq("id", ref.offeringId)
      .maybeSingle();

    if (!data) return null;
    if (data.status !== "active") return null;
    if (data.moderation_status !== "approved") return null;
    if (data.expires_at && new Date(data.expires_at) <= new Date()) return null;

    return { ownerProfileId: data.provider_profile_id, targetCategory };
  }

  const { data } = await supabase
    .from("institutional_offering")
    .select("id, created_by, status, moderation_status, expires_at")
    .eq("id", ref.offeringId)
    .maybeSingle();

  if (!data) return null;
  if (data.status !== "active") return null;
  if (data.moderation_status !== "approved") return null;
  if (data.expires_at && new Date(data.expires_at) <= new Date()) return null;

  return { ownerProfileId: data.created_by, targetCategory };
}

export async function assertOfferingVisible(
  ref: OfferingTargetRef,
): Promise<OfferingVisibilityResult> {
  const result = await resolveVisibleOfferingOwner(ref);
  if (!result) {
    const label = ref.category === "listings" ? "Listing" : ref.category === "services" ? "Service offering" : "Institutional offering";
    throw new NotFoundError(`${label} not found or not visible`);
  }
  return result;
}

export function offeringUrlPath(ref: OfferingTargetRef): string {
  if (ref.category === "listings") return `/listings/${ref.offeringId}`;
  if (ref.category === "services") return `/services/${ref.offeringId}`;
  return `/institutions/${ref.offeringId}`;
}