import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { ListingCredit, CreditTransaction, CreditSummary } from "@/types/credit.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError } from "@/types/auth.types";

export async function getCredits(session: Session): Promise<CreditSummary> {
  if (!session.profile) return { totalPurchased: 0, totalRemaining: 0, totalConsumed: 0, credits: [] };
  const supabase = await getSupabaseAuthenticated();

  const { data: credits } = await supabase
    .from("listing_credit")
    .select("*")
    .eq("profile_id", session.profile.id)
    .order("created_at", { ascending: false });

  const creditRows = (credits as ListingCredit[] | null) ?? [];
  const totalPurchased = creditRows.reduce((sum, c) => sum + c.credits_purchased, 0);
  const totalRemaining = creditRows.reduce((sum, c) => sum + c.credits_remaining, 0);
  const totalConsumed = totalPurchased - totalRemaining;

  return {
    totalPurchased,
    totalRemaining,
    totalConsumed,
    credits: creditRows,
  };
}

export async function consumeCredit(session: Session, listingId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { error } = await supabase.rpc("consume_credit_atomic", {
    p_profile_id: session.profile.id,
    p_listing_id: listingId,
  });

  if (error) {
    if (error.message.includes("No credits available")) {
      throw new AuthorizationError("No credits available. Purchase credits first.", 402);
    }
    throw new Error(`Failed to consume credit: ${error.message}`);
  }
}

export async function useCreditForListing(session: Session, listingId: string): Promise<void> {
  await consumeCredit(session, listingId);

  const supabase = await getSupabaseServiceRole();
  const { error: rpcError } = await supabase.rpc("transition_listing_status", {
    p_listing_id: listingId,
    p_new_status: "pending_review",
    p_actor: session.clerkUserId,
    p_reason: "Credit consumed for listing publication",
  });

  if (rpcError) throw new Error(`Failed to transition listing status: ${rpcError.message}`);
}

export async function getCreditTransactions(session: Session): Promise<CreditTransaction[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseAuthenticated();

  const { data: credits } = await supabase
    .from("listing_credit")
    .select("id")
    .eq("profile_id", session.profile.id);

  if (!credits || credits.length === 0) return [];
  const creditIds = (credits as { id: string }[]).map((c) => c.id);

  const { data: transactions } = await supabase
    .from("credit_transaction")
    .select("*")
    .in("credit_id", creditIds)
    .order("created_at", { ascending: false });

  return (transactions as CreditTransaction[] | null) ?? [];
}