import { apiGet, apiPost, apiDelete } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { UploadUrlResponse, ConfirmResult, MediaAsset } from "@/types/media.types";
import { uploadUrlRequestSchema, confirmUploadSchema } from "@/schemas/media.schema";
import type { UploadUrlRequest, ConfirmUploadRequest } from "@/schemas/media.schema";

export async function getUploadUrl(input: UploadUrlRequest): Promise<ApiResult<UploadUrlResponse>> {
  const parsed = uploadUrlRequestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid upload request",
        statusCode: 422,
      },
    };
  }
  return apiPost<UploadUrlResponse>(endpoints.mediaUploadUrl, parsed.data);
}

export async function confirmUpload(input: ConfirmUploadRequest): Promise<ApiResult<ConfirmResult>> {
  const parsed = confirmUploadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid confirm request",
        statusCode: 422,
      },
    };
  }
  return apiPost<ConfirmResult>(endpoints.mediaConfirm, parsed.data);
}

export async function deleteMedia(mediaId: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiDelete<{ deleted: boolean }>(endpoints.mediaDelete(mediaId));
}

export async function getMediaAssets(entityType: string, entityId: string): Promise<ApiResult<MediaAsset[]>> {
  return apiGet<MediaAsset[]>(`/media`, { entity_type: entityType, entity_id: entityId });
}