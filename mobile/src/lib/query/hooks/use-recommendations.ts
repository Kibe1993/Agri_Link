import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import {
  getRecommendations,
  submitRecommendationFeedback,
  type RecommendationParams,
} from "@/services/recommendation.service";

export function useRecommendations(
  params: RecommendationParams,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...queryKeys.recommendations, params],
    queryFn: async () => {
      const result = await getRecommendations(params);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load recommendations");
      }
      return result.data;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

export function useRecommendationFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { listingId: string; feedbackType: "dismissed" | "not_relevant" | "useful" }) => {
      const result = await submitRecommendationFeedback(vars.listingId, {
        feedbackType: vars.feedbackType,
      });
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to submit feedback");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.recommendations });
    },
  });
}