import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { resolveVisibleOfferingOwner } from "@/services/offering-visibility.service";
import { offeringUrlPath } from "@/services/offering-visibility.service";
import { getEnv } from "@/lib/env";
import type { Session } from "@/types/auth.types";
import type { OfferingTargetRef, ShareMethod, ShareStatus } from "@/types/interaction.types";
import { TARGET_CATEGORY_MAP } from "@/types/interaction.types";

export function buildCanonicalShareUrl(ref: OfferingTargetRef): string {
  const appUrl = getEnv().NEXT_PUBLIC_APP_URL;
  return `${appUrl}${offeringUrlPath(ref)}`;
}

export function buildWhatsAppShareUrl(ref: OfferingTargetRef, title?: string | null): string {
  const url = buildCanonicalShareUrl(ref);
  const text = title ? `${title} — ${url}` : url;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function recordShareEvent(
  ref: OfferingTargetRef,
  method: ShareMethod,
  status: ShareStatus,
  session: Session | null,
  visitorIdentifier?: string | null,
): Promise<void> {
  const offering = await resolveVisibleOfferingOwner(ref);
  if (!offering) return;

  const supabase = await getSupabaseServiceRole();
  const targetCategory = TARGET_CATEGORY_MAP[ref.category];

  const { error } = await supabase.from("share_event").insert({
    target_category: targetCategory,
    listing_id: ref.category === "listings" ? ref.offeringId : null,
    service_offering_id: ref.category === "services" ? ref.offeringId : null,
    institutional_offering_id: ref.category === "institutions" ? ref.offeringId : null,
    actor_profile_id: session?.profile?.id ?? null,
    visitor_identifier: visitorIdentifier ?? null,
    method,
    status,
  });
  if (error) console.error("[share.service] failed to record share event:", error.message);
}