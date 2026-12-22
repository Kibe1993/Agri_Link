import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { getCounties, getLocalities } from "@/services/county.service";

export function useCounties() {
  return useQuery({
    queryKey: queryKeys.counties,
    queryFn: async () => {
      const result = await getCounties();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load counties");
      }
      return result.data;
    },
    staleTime: 1000 * 60 * 30,
  });
}

export function useLocalities(countyId: string | null) {
  return useQuery({
    queryKey: [...queryKeys.counties, "localities", countyId] as const,
    queryFn: async () => {
      if (!countyId) throw new Error("County ID required");
      const result = await getLocalities(countyId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load localities");
      }
      return result.data;
    },
    enabled: !!countyId,
  });
}