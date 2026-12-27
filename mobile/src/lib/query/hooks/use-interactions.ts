import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import {
  getComments,
  postComment,
  editComment,
  deleteComment,
  setCommentReaction,
  setOfferingReaction,
  getOfferingReactionSummary,
  reportComment,
  toggleFavorite,
  getFavorites,
  removeFavorite,
} from "@/services/interaction.service";
import type { OfferingCategory } from "@/types/interaction.types";
import type { CreateCommentInput, EditCommentInput } from "@/schemas/comment.schema";
import type { ReactionInput } from "@/schemas/reaction.schema";
import type { CreateCommentReportInput } from "@/schemas/comment-report.schema";

export function useComments(category: OfferingCategory, offeringId: string, page = 1, pageSize = 20) {
  return useQuery({
    queryKey: [...queryKeys.comments(category, offeringId), page, pageSize] as const,
    queryFn: async () => {
      const result = await getComments(category, offeringId, { page, pageSize });
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load comments");
      }
      return result.data;
    },
    enabled: !!offeringId,
  });
}

export function usePostComment(category: OfferingCategory, offeringId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateCommentInput) => {
      const result = await postComment(category, offeringId, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to post comment");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(category, offeringId) });
    },
  });
}

export function useEditComment(category: OfferingCategory, offeringId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId, input }: { commentId: string; input: EditCommentInput }) => {
      const result = await editComment(commentId, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to edit comment");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(category, offeringId) });
    },
  });
}

export function useDeleteComment(category: OfferingCategory, offeringId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (commentId: string) => {
      const result = await deleteComment(commentId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to delete comment");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(category, offeringId) });
    },
  });
}

export function useCommentReaction(category: OfferingCategory, offeringId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId, input }: { commentId: string; input: ReactionInput }) => {
      const result = await setCommentReaction(commentId, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to set reaction");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(category, offeringId) });
    },
  });
}

export function useOfferingReaction(category: OfferingCategory, offeringId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ReactionInput) => {
      const result = await setOfferingReaction(category, offeringId, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to set reaction");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.comments(category, offeringId) });
      queryClient.invalidateQueries({ queryKey: ["reaction", category, offeringId] });
    },
  });
}

export function useOfferingReactionState(category: OfferingCategory, offeringId: string) {
  return useQuery({
    queryKey: ["reaction", category, offeringId] as const,
    queryFn: async () => {
      const result = await getOfferingReactionSummary(category, offeringId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load reaction state");
      }
      return result.data;
    },
    enabled: !!offeringId,
  });
}

export function useReportComment() {
  return useMutation({
    mutationFn: async ({ commentId, input }: { commentId: string; input: CreateCommentReportInput }) => {
      const result = await reportComment(commentId, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to report comment");
      }
      return result.data;
    },
  });
}

export function useFavorites() {
  return useQuery({
    queryKey: queryKeys.favorites,
    queryFn: async () => {
      const result = await getFavorites();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load favorites");
      }
      return result.data;
    },
  });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (listingId: string) => {
      const result = await toggleFavorite(listingId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to toggle favorite");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
      queryClient.invalidateQueries({ queryKey: ["saved"] });
    },
  });
}

export function useRemoveFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (listingId: string) => {
      const result = await removeFavorite(listingId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to remove favorite");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.favorites });
      queryClient.invalidateQueries({ queryKey: ["saved"] });
    },
  });
}