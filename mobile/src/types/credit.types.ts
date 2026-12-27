export type ListingCredit = {
  id: string;
  profile_id: string;
  payment_id: string;
  credits_purchased: number;
  credits_remaining: number;
  created_at: string;
};

export type CreditTransaction = {
  id: string;
  credit_id: string;
  listing_id: string | null;
  transaction_type: "purchase" | "consumption" | "refund" | "administrative_adjustment";
  amount: number;
  created_at: string;
};

export type CreditSummary = {
  totalPurchased: number;
  totalRemaining: number;
  totalConsumed: number;
  credits: ListingCredit[];
  transactions: CreditTransaction[];
};