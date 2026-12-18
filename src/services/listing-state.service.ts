import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type {
  PaymentState,
  EntitlementState,
  VerificationState,
  PublicationState,
  StateValidationResult,
} from "@/types/unified-profile.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

export function validateStateCombination(
  payment: PaymentState | null,
  entitlement: EntitlementState,
  verification: VerificationState,
  moderation: string | null,
  publication: PublicationState | null,
  isCommercial: boolean,
): StateValidationResult {
  if (publication === "published" && isCommercial && payment !== "paid") {
    return { valid: false, reason: "Cannot publish commercial listing without paid payment" };
  }
  if (publication === "published" && moderation === "rejected") {
    return { valid: false, reason: "Cannot publish rejected listing" };
  }
  if (publication === "published" && moderation === "suspended") {
    return { valid: false, reason: "Cannot publish suspended listing" };
  }
  if (publication === "published" && isCommercial && verification === "pending") {
    return { valid: false, reason: "Cannot publish commercial listing with pending verification" };
  }
  if (publication === "published" && payment === "failed") {
    return { valid: false, reason: "Cannot publish listing with failed payment" };
  }
  if (publication === "published" && payment === "refunded") {
    return { valid: false, reason: "Cannot publish listing with refunded payment" };
  }
  if (entitlement === "consumed" && isCommercial && payment !== null && payment !== "paid" && payment !== "unpaid") {
    return { valid: false, reason: "Consumed entitlement with invalid payment state" };
  }
  return { valid: true };
}

export async function transitionListingState(
  session: Session,
  listingId: string,
  update: {
    paymentState?: PaymentState;
    entitlementState?: EntitlementState;
    verificationState?: VerificationState;
    moderationState?: string;
    publicationState?: PublicationState;
  },
  reason?: string,
): Promise<unknown> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = await getSupabaseServiceRole();

  const { data: listing } = await supabase
    .from("listing")
    .select("seller_profile_id")
    .eq("id", listingId)
    .single();

  if (!listing) throw new Error("Listing not found");

  const isOwner = (listing as { seller_profile_id: string }).seller_profile_id === session.profile.id;
  const isAdmin = session.role === "admin";

  if (!isOwner && !isAdmin) {
    throw new AuthorizationError("You do not own this listing", 403);
  }

  const { data, error } = await supabase.rpc("transition_listing_state_5d", {
    p_listing_id: listingId,
    p_payment_state: update.paymentState ?? null,
    p_entitlement_state: update.entitlementState ?? null,
    p_verification_state: update.verificationState ?? null,
    p_moderation_state: update.moderationState ?? null,
    p_publication_state: update.publicationState ?? null,
    p_actor: session.profile.id,
    p_reason: reason ?? null,
  });

  if (error) throw new Error(`Failed to transition listing state: ${error.message}`);

  return data;
}