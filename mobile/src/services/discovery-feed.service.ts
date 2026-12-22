import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { DiscoveryFeedResult } from "@/types/discovery-feed.types";

export async function getDiscoveryFeed(page = 1, pageSize = 20): Promise<ApiResult<DiscoveryFeedResult>> {
  return apiGet<DiscoveryFeedResult>(endpoints.discoveryFeed, { page, pageSize });
}