import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { search } from "@/services/search.service";
import type { SearchParamsInput } from "@/schemas/search.schema";

export function useSearch(
  params: SearchParamsInput,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.search(params),
    queryFn: async () => {
      const result = await search(params);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Search failed");
      }
      return result.data;
    },
    staleTime: 1000 * 60,
    enabled: options?.enabled ?? true,
  });
}