import { getSupabaseServiceRole } from "@/lib/supabase/service-role";

type AcquisitionMetrics = {
  totalUsers: number;
  totalSellers: number;
  totalBuyers: number;
  newUsers30d: number;
};

type MarketplaceMetrics = {
  activeListings: number;
  pendingModeration: number;
  expiredListings: number;
  listingsByCategory: Record<string, number>;
};

type EngagementMetrics = {
  totalViews: number;
  totalContacts: number;
  totalFavorites: number;
  activeBuyerRequests: number;
};

type RevenueMetrics = {
  grossRevenue: number;
  netRevenue: number;
  reversals: number;
  failedPayments: number;
};

type LiquidityMetrics = {
  activeSellers: number;
  activeBuyers: number;
  avgEnquiriesPerListing: number;
};

export type AnalyticsOverview = {
  acquisition: AcquisitionMetrics;
  marketplace: MarketplaceMetrics;
  engagement: EngagementMetrics;
  revenue: RevenueMetrics;
  liquidity: LiquidityMetrics;
};

export async function getAnalyticsOverview(): Promise<AnalyticsOverview> {
  const supabase = await getSupabaseServiceRole();

  const [profiles, capabilities, listings, payments, contacts, favorites, buyerRequests] =
    await Promise.all([
      supabase.from("profile").select("id, account_type, created_at"),
      supabase.from("user_capability").select("profile_id, capability"),
      supabase.from("listing").select("id, status, category_id, views_count, seller_profile_id"),
      supabase
        .from("payment")
        .select("id, status, amount, payment_purpose, fulfilment_status"),
      supabase.from("contact_event").select("id", { count: "exact", head: true }),
      supabase.from("favorite").select("id", { count: "exact", head: true }),
      supabase.from("buyer_request").select("id, status"),
    ]);

  const profileData = profiles.data ?? [];
  const capabilityData = capabilities.data ?? [];
  const listingData = listings.data ?? [];
  const paymentData = payments.data ?? [];
  const buyerRequestData = buyerRequests.data ?? [];

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const sellerProfileIds = new Set(
    capabilityData
      .filter(
        (c) => c.capability === "individual_seller" || c.capability === "business_seller",
      )
      .map((c) => c.profile_id),
  );
  const buyerProfileIds = new Set(
    capabilityData.filter((c) => c.capability === "buyer").map((c) => c.profile_id),
  );

  const acquisition: AcquisitionMetrics = {
    totalUsers: profileData.length,
    totalSellers: sellerProfileIds.size,
    totalBuyers: buyerProfileIds.size,
    newUsers30d: profileData.filter((p) => new Date(p.created_at) >= thirtyDaysAgo).length,
  };

  const categoryCounts: Record<string, number> = {};
  for (const listing of listingData) {
    const catId = listing.category_id ?? "uncategorized";
    categoryCounts[catId] = (categoryCounts[catId] ?? 0) + 1;
  }

  const marketplace: MarketplaceMetrics = {
    activeListings: listingData.filter((l) => l.status === "active").length,
    pendingModeration: listingData.filter((l) => l.status === "pending_review").length,
    expiredListings: listingData.filter((l) => l.status === "expired").length,
    listingsByCategory: categoryCounts,
  };

  const totalViews = listingData.reduce((sum, l) => sum + (l.views_count ?? 0), 0);

  const engagement: EngagementMetrics = {
    totalViews,
    totalContacts: contacts.count ?? 0,
    totalFavorites: favorites.count ?? 0,
    activeBuyerRequests: buyerRequestData.filter((r) => r.status === "active").length,
  };

  const successfulPayments = paymentData.filter((p) => p.status === "successful");
  const reversedPayments = paymentData.filter((p) => p.status === "reversed");
  const failedPayments = paymentData.filter((p) => p.status === "failed");

  const grossRevenue = successfulPayments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
  const reversalAmount = reversedPayments.reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  const revenue: RevenueMetrics = {
    grossRevenue,
    netRevenue: grossRevenue - reversalAmount,
    reversals: reversedPayments.length,
    failedPayments: failedPayments.length,
  };

  const activeSellerIds = new Set(
    listingData
      .filter((l) => l.status === "active")
      .map((l) => l.seller_profile_id),
  );

  const liquidity: LiquidityMetrics = {
    activeSellers: activeSellerIds.size,
    activeBuyers: acquisition.totalBuyers,
    avgEnquiriesPerListing:
      marketplace.activeListings > 0
        ? Number((engagement.totalContacts / marketplace.activeListings).toFixed(2))
        : 0,
  };

  return { acquisition, marketplace, engagement, revenue, liquidity };
}