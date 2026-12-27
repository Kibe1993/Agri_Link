import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { getEligibleCreditPackages } from "@/services/credit-package.service";

export function useCreditPackages() {
  return useQuery({
    queryKey: queryKeys.creditPackages,
    queryFn: async () => {
      const result = await getEligibleCreditPackages();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load credit packages");
      }
      return result.data;
    },
  });
}