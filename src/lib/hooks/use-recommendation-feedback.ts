"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios-client";

type FeedbackType = "dismissed" | "not_relevant" | "useful";

const RECOMMENDATIONS_KEY = ["recommendations"] as const;

/**
 * Web client-side hook for recommendation feedback.
 *
 * POST /api/recommendations/[id]/feedback
 * On success, invalidates the recommendations query so the dismissed
 * listing disappears from the list.
 */
export function useRecommendationFeedback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (vars: { listingId: string; feedbackType: FeedbackType }) => {
      await apiClient.post(
        `/api/recommendations/${vars.listingId}/feedback`,
        { feedbackType: vars.feedbackType },
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: RECOMMENDATIONS_KEY });
    },
  });
}