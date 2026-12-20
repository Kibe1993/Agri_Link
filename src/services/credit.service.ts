import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import type { ListingCredit, CreditTransaction, CreditSummary } from "@/types/credit.types";

import type { Session } from "@/types/auth.types";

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