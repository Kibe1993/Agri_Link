import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { getDiscoveryFeed } from "@/services/discovery-feed.service";

export function useDiscoveryFeed(
  page = 1,
  pageSize = 20,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...queryKeys.discoveryFeed, page, pageSize] as const,
    queryFn: async () => {
      const result = await getDiscoveryFeed(page, pageSize);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load feed");
      }
      return result.data;
    },
    staleTime: 1000 * 60 * 2,
    enabled: options?.enabled ?? true,
  });
}