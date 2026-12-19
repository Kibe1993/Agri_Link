import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { ListingCredit, CreditTransaction, CreditSummary } from "@/types/credit.types";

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
  const creditIds = creditRows.map((credit) => credit.id);
  let totalConsumed = 0;

  if (creditIds.length > 0) {
    const { data: transactions } = await supabase
      .from("credit_transaction")
      .select("transaction_type, amount")
      .in("credit_id", creditIds);
    totalConsumed = ((transactions as { transaction_type: string; amount: number }[] | null) ?? [])
      .filter((transaction) => transaction.transaction_type === "consumption")
      .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);
  }

  return {
    totalPurchased,
    totalRemaining,
    totalConsumed,
    credits: creditRows,
  };
}

export async function getCreditBalance(session: Session): Promise<number> {
  if (!session.profile) return 0;
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("listing_credit")
    .select("credits_remaining")
    .eq("profile_id", session.profile.id);
  const rows = (data as { credits_remaining: number }[] | null) ?? [];
  return rows.reduce((sum, r) => sum + r.credits_remaining, 0);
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

export async function publishWithCredit(session: Session, listingId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { error } = await supabase.rpc("consume_credit_and_publish", {
    p_listing_id: listingId,
    p_profile_id: session.profile.id,
    p_actor: session.clerkUserId,
    p_admin_bypass: false,
  });

  if (error) {
    if (error.message.includes("No credits available")) {
      throw new AuthorizationError("No credits available. Purchase credits first.", 402);
    }
    if (error.message.includes("Insufficient credits")) {
      throw new AuthorizationError("Insufficient credits for publication.", 402);
    }
    if (error.message.includes("Cannot publish listing in status")) {
      throw new AuthorizationError(error.message, 422);
    }
    throw new Error(`Failed to publish with credit: ${error.message}`);
  }
}

export async function publishWithAdminBypass(
  session: Session,
  listingId: string,
  reason: string,
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { error } = await supabase.rpc("consume_credit_and_publish", {
    p_listing_id: listingId,
    p_profile_id: session.profile.id,
    p_actor: session.clerkUserId,
    p_admin_bypass: true,
    p_bypass_reason: reason,
  });

  if (error) {
    if (error.message.includes("Cannot publish listing in status")) {
      throw new AuthorizationError(error.message, 422);
    }
    throw new Error(`Failed to publish with admin bypass: ${error.message}`);
  }
}

export async function useCreditForListing(session: Session, listingId: string): Promise<void> {
  await publishWithCredit(session, listingId);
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