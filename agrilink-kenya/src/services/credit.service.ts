import { getSupabaseServer } from "@/lib/supabase/server";
import type { ListingCredit, CreditTransaction, CreditSummary } from "@/types/credit.types";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";

type CreditTransactionInsert = Database["public"]["Tables"]["credit_transaction"]["Insert"];

export async function getCredits(session: Session): Promise<CreditSummary> {
  if (!session.profile) return { totalPurchased: 0, totalRemaining: 0, totalConsumed: 0, credits: [] };
  const supabase = await getSupabaseServer();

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
  const supabase = await getSupabaseServer();

  const { data: credits } = await supabase
    .from("listing_credit")
    .select("*")
    .eq("profile_id", session.profile.id)
    .gt("credits_remaining", 0)
    .order("created_at", { ascending: true });

  if (!credits || credits.length === 0) {
    throw new AuthorizationError("No credits available. Purchase credits first.", 402);
  }

  const credit = credits[0] as ListingCredit;

  const { data: updated, error: decrementError } = await supabase
    .from("listing_credit")
    .update({ credits_remaining: credit.credits_remaining - 1 })
    .eq("id", credit.id)
    .gt("credits_remaining", 0)
    .select("*")
    .maybeSingle();

  if (decrementError || !updated) {
    throw new AuthorizationError("No credits available or concurrent consumption detected", 402);
  }

  const txnInsert: CreditTransactionInsert = {
    credit_id: credit.id,
    listing_id: listingId,
    transaction_type: "consumption",
    amount: -1,
  };
  const { error: txnError } = await supabase.from("credit_transaction").insert(txnInsert);
  if (txnError) throw new Error(`Failed to record credit transaction: ${txnError.message}`);
}

export async function getCreditTransactions(session: Session): Promise<CreditTransaction[]> {
  if (!session.profile) return [];
  const supabase = await getSupabaseServer();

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