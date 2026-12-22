import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getUploadUrl, confirmUpload, deleteMedia } from "@/services/media.service";
import type { UploadUrlRequest, ConfirmUploadRequest } from "@/schemas/media.schema";

export function useGetUploadUrl() {
  return useMutation({
    mutationFn: async (input: UploadUrlRequest) => {
      const result = await getUploadUrl(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to get upload URL");
      }
      return result.data;
    },
  });
}

export function useConfirmUpload() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: ConfirmUploadRequest) => {
      const result = await confirmUpload(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to confirm upload");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listing"] });
    },
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (mediaId: string) => {
      const result = await deleteMedia(mediaId);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to delete media");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listing"] });
    },
  });
}