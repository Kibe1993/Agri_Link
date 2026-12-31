import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import {
  getListing,
  createDraft,
  createPost,
  updateListing,
  deleteListing,
  publishListing,
  renewListing,
  pauseListing,
  markListingSold,
  reactivateListing,
} from "@/services/listing.service";
import type { CreateDraftInput, UpdateListingInput } from "@/schemas/listing.schema";
import type { PublishInput, PublishResult, Listing } from "@/types/listing.types";
import type { CreatePostResult } from "@/services/listing.service";
import type { ApiResult } from "@/lib/api/types";

export function useListing(id: string) {
  return useQuery({
    queryKey: queryKeys.listing(id),
    queryFn: async () => {
      const result = await getListing(id);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load listing");
      }
      return result.data;
    },
    enabled: !!id,
  });
}

export function useCreateDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateDraftInput) => {
      const result = await createDraft(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to create draft");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

/** L-14: Use /api/posts/create for commercial classification + pricing */
export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateDraftInput & { activity: string }) => {
      const result = await createPost(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to create post");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useUpdateListing(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: UpdateListingInput) => {
      const result = await updateListing(id, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to update listing");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.listing(id) });
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useDeleteListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteListing(id);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to delete listing");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function usePublishListing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input?: PublishInput }) => {
      const result = await publishListing(id, input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to publish listing");
      }
      return result.data;
    },
    onSuccess: (data) => {
      if (data.status === "active") {
        queryClient.invalidateQueries({ queryKey: ["listings"] });
      }
    },
    onError: (error, variables) => {
      console.error("publication.mobile.failed", {
        listingId: variables.id,
        message: error instanceof Error ? error.message : String(error),
      });
    },
  });
}
function useListingAction(actionFn: (id: string) => Promise<ApiResult<Listing>>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const result = await actionFn(id);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Action failed");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });
}

export function useRenewListing() {
  return useListingAction(renewListing);
}

export function usePauseListing() {
  return useListingAction(pauseListing);
}

export function useMarkListingSold() {
  return useListingAction(markListingSold);
}

export function useReactivateListing() {
  return useListingAction(reactivateListing);
}