import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getEnv } from "@/lib/env";
import type {
  DiscoveryFeedItem,
  DiscoveryFeedResult,
  FeedSource,
} from "@/types/discovery-feed.types";

/** Shape returned by the migration-210 `get_discovery_feed` RPC. */
type RpcListing = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number;
  price_unit: string | null;
  is_featured: boolean;
  created_at: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  offering_family: string;
  seller_profile_id: string;
  seller_name: string | null;
  seller_avatar_url: string | null;
  primary_image_url: string | null;
  images: string[] | null;
  source?: string;
  relevance_score?: number;
  explanation?: string;
};

type RpcFeedResponse = {
  listings: RpcListing[];
  cross_market: RpcListing[];
  has_history?: boolean;
};

const SOURCE_REASONS: Record<FeedSource, string> = {
  saved_search_match: "Matches your saved search",
  category_affinity: "Recently listed in a category you have shown interest in",
  nearby: "Near your location",
  related_category: "Related to a category you have viewed",
  recent: "Recently listed on Agrilink",
};

function normalizeSource(source: string | undefined): FeedSource {
  if (source && source in SOURCE_REASONS) return source as FeedSource;
  return "recent";
}

/** Map a raw RPC listing row to a {@link DiscoveryFeedItem}. */
function mapRpcListing(
  row: RpcListing,
  defaultSource: FeedSource,
): DiscoveryFeedItem {
  const source = normalizeSource(row.source) ?? defaultSource;
  return {
    listing_id: row.id,
    source,
    relevance_score: row.relevance_score ?? 0,
    explanation: row.explanation ?? SOURCE_REASONS[source],
    title: row.title,
    slug: row.slug,
    price: row.price,
    price_unit: row.price_unit,
    primary_image_url: row.primary_image_url ?? null,
    images: (row.images ?? []).filter((url): url is string => typeof url === "string" && url.length > 0),
    description: row.description ?? null,
    seller_name: row.seller_name ?? null,
    seller_avatar_url: row.seller_avatar_url ?? null,
    category_name: row.category_name,
    category_slug: row.category_slug,
    created_at: row.created_at,
  };
}

export async function getDiscoveryFeed(
  buyerProfileId: string,
  page = 1,
  pageSize = 20,
): Promise<DiscoveryFeedResult> {
  const env = getEnv();
  const supabase = await getSupabaseServiceRole();

  const offset = (page - 1) * pageSize;

  const { data, error } = await supabase.rpc("get_discovery_feed", {
    p_buyer_profile_id: buyerProfileId,
    p_limit: pageSize,
    p_offset: offset,
    p_freshness_days: env.DISCOVERY_FEED_FRESHNESS_DAYS,
  });

  if (error) {
    throw new Error(`Failed to fetch discovery feed: ${error.message}`);
  }

  const response = data as RpcFeedResponse | null;
  const listings = response?.listings ?? [];
  const crossMarket = response?.cross_market ?? [];
  const hasHistory = response?.has_history ?? false;

  const items: DiscoveryFeedItem[] = [
    ...listings.map((row) => mapRpcListing(row, "recent")),
    ...crossMarket.map((row) => mapRpcListing(row, "related_category")),
  ];

  return {
    items,
    has_history: hasHistory || items.length > 0,
    page,
    page_size: pageSize,
    has_more: listings.length === pageSize,
  };
}