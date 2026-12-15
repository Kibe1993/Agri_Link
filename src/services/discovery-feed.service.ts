import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getEnv } from "@/lib/env";
import type {
  DiscoveryFeedItem,
  DiscoveryFeedResult,
  FeedSource,
} from "@/types/discovery-feed.types";

type RpcFeedResponse = {
  items: DiscoveryFeedItem[];
  has_history: boolean;
};

const SOURCE_REASONS: Record<FeedSource, string> = {
  saved_search_match: "Matches your saved search",
  category_affinity: "Recently listed in a category you have shown interest in",
  nearby: "Near your location",
  related_category: "Related to a category you have viewed",
  recent: "Recently listed on Agrilink",
};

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
  const items = response?.items ?? [];
  const hasHistory = response?.has_history ?? false;

  const enrichedItems = items.map((item) => ({
    ...item,
    explanation: item.explanation || SOURCE_REASONS[item.source] || "Recommended for you",
  }));

  return {
    items: enrichedItems,
    has_history: hasHistory,
    page,
    page_size: pageSize,
    has_more: enrichedItems.length === pageSize,
  };
}