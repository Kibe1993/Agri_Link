import { z } from "zod";
import type { Session } from "@/types/auth.types";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { requirePermission } from "@/lib/permissions";
import {
  PublicationAuthorisationError,
  mapRpcExceptionToAuthorisationError,
} from "@/lib/errors/publication-authorisation.error";

const authorisationMethodSchema = z.enum([
  "credits",
  "direct_payment",
  "free_entitlement",
  "admin_exemption",
]);

const authorisationContextSchema = z.object({
  paymentId: z.string().uuid().optional(),
  subscriptionId: z.string().uuid().optional(),
  bypassReason: z.string().min(1).max(500).optional(),
});

export type AuthorisationMethod = z.infer<typeof authorisationMethodSchema>;
export type AuthorisationContext = z.infer<typeof authorisationContextSchema>;

export type AuthorisationResult = {
  listingId: string;
  method: AuthorisationMethod;
  reference: string;
};

export async function authorisePublication(
  session: Session,
  listingId: string,
  method: AuthorisationMethod,
  context?: AuthorisationContext,
): Promise<AuthorisationResult> {
  const validatedMethod = authorisationMethodSchema.parse(method);
  const validatedContext = authorisationContextSchema.parse(context ?? {});

  if (!session.profile) {
    throw new PublicationAuthorisationError("NOT_OWNER", "Profile required");
  }

  if (validatedMethod === "admin_exemption") {
    requirePermission(session, "admin:credits:bypass");
    if (!validatedContext.bypassReason) {
      throw new PublicationAuthorisationError(
        "BYPASS_REASON_REQUIRED",
        "Bypass reason required for admin exemption",
      );
    }
  }

  const supabase = await getSupabaseServiceRole();

  const { data, error } = await supabase.rpc("authorise_publication", {
    p_listing_id: listingId,
    p_profile_id: session.profile.id,
    p_actor: session.clerkUserId,
    p_method: validatedMethod,
    p_payment_id: validatedContext.paymentId,
    p_subscription_id: validatedContext.subscriptionId,
    p_bypass_reason: validatedContext.bypassReason,
  });

  if (error) {
    const authError = mapRpcExceptionToAuthorisationError(error.message);
    console.warn("publication.authorisation.denied", {
      listing_id: listingId,
      profile_id: session.profile.id,
      attempted_method: validatedMethod,
      reason: authError.message,
      error_code: authError.code,
    });
    throw authError;
  }

  const reference = data as string;

  console.info("publication.authorisation.granted", {
    listing_id: listingId,
    profile_id: session.profile.id,
    method: validatedMethod,
    reference,
  });

  return {
    listingId,
    method: validatedMethod,
    reference,
  };
}