import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { initiatePayment } from "@/services/payment.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { BuyerRequest } from "@/types/buyer-request.types";

export async function initiateBuyerRequestRenewal(
  session: Session,
  requestId: string,
): Promise<{ paymentId: string; checkoutRequestId: string; customerMessage: string }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const supabase = await getSupabaseAuthenticated();
  const { data: existing } = await supabase
    .from("buyer_request")
    .select("*")
    .eq("id", requestId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Buyer request not found");
  const request = existing as BuyerRequest;
  if (request.profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this request", 403);
  }

  if (request.status !== "expired" && request.status !== "active") {
    throw new AuthorizationError(`Cannot renew a ${request.status} request`, 422);
  }

  const serviceRole = await getSupabaseServiceRole();
  const { data: config } = await serviceRole
    .from("pricing_config")
    .select("value")
    .eq("key", "buyer_request_renewal_fee")
    .maybeSingle();

  const fee = Number((config as { value: string } | null)?.value ?? "0");

  if (fee === 0) {
    const newExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await supabase
      .from("buyer_request")
      .update({ status: "active", expires_at: newExpiry })
      .eq("id", requestId);
    return { paymentId: "", checkoutRequestId: "", customerMessage: "Renewed for free" };
  }

  return initiatePayment(session, { buyer_request_id: requestId });
}