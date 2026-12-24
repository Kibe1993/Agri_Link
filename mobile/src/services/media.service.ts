import { apiGet, apiPost, apiDelete } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { UploadUrlResponse, ConfirmResult, MediaAsset, EntityType } from "@/types/media.types";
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

export type UploadMediaParams = {
  entityType: EntityType;
  entityId: string;
  fileUri: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  onProgress?: (progress: number) => void;
};

export async function uploadMedia(params: UploadMediaParams): Promise<ApiResult<ConfirmResult>> {
  const urlResult = await getUploadUrl({
    entity: { entity_type: params.entityType, entity_id: params.entityId },
    file: {
      filename: params.filename,
      mime_type: params.mimeType,
      size_bytes: params.sizeBytes,
      media_type: "image",
      width: params.width,
      height: params.height,
    },
  });
  if (!urlResult.ok || !urlResult.data) {
    return {
      ok: false,
      data: null,
      error: urlResult.error ?? {
        code: "upload.url_failed",
        message: "Failed to get upload URL",
        statusCode: 500,
      },
    };
  }

  const uploadUrl = urlResult.data;
  try {
    const fileResponse = await fetch(params.fileUri);
    const blob = await fileResponse.blob();

    const xhr = new XMLHttpRequest();
    await new Promise<void>((resolve, reject) => {
      xhr.upload.onprogress = (event: ProgressEvent) => {
        if (event.lengthComputable && params.onProgress) {
          params.onProgress(event.loaded / event.total);
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve();
        else reject(new Error(`Upload failed with status ${xhr.status}`));
      };
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.open(uploadUrl.uploadMethod, uploadUrl.uploadUrl);
      for (const [key, value] of Object.entries(uploadUrl.headers)) {
        xhr.setRequestHeader(key, value);
      }
      xhr.send(blob);
    });
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: {
        code: "upload.failed",
        message: err instanceof Error ? err.message : "Upload failed",
        statusCode: 500,
      },
    };
  }

  return confirmUpload({
    entity: { entity_type: params.entityType, entity_id: params.entityId },
    storage_path: uploadUrl.storagePath,
  });
}