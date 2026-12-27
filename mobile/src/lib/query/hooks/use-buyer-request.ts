import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getMyBuyerRequests,
  renewBuyerRequest,
  type MyBuyerRequest,
  type BuyerRequestRenewalResult,
} from "@/services/buyer-request.service";

export function useMyBuyerRequests(enabled: boolean) {
  return useQuery({
    queryKey: ["buyer-requests", "mine"],
    queryFn: async () => {
      const result = await getMyBuyerRequests();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load buyer requests");
      }
      return result.data;
    },
    enabled,
  });
}

export function useRenewBuyerRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string): Promise<BuyerRequestRenewalResult> => {
      const result = await renewBuyerRequest(id);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to renew buyer request");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["buyer-requests", "mine"] });
    },
  });
}

export type { MyBuyerRequest };