import * as FileSystem from "expo-file-system/legacy";
import { apiGet, apiPost, apiPatch, apiDelete, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { UploadUrlResponse, ConfirmResult, MediaAsset, EntityType, MediaType } from "@/types/media.types";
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

/** S8: web returns {asset: MediaAsset}, unwrap to bare ConfirmResult */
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
  try {
    const response = await getApiClient().post(endpoints.mediaConfirm, parsed.data);
    const body = response.data as { asset?: ConfirmResult };
    if (body.asset) {
      return ok(body.asset);
    }
    return fail({
      code: "upload.confirm_failed",
      message: "Failed to confirm upload",
      statusCode: 500,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S7: web returns 204 empty on success, map to {deleted: true} */
export async function deleteMedia(mediaId: string): Promise<ApiResult<{ deleted: boolean }>> {
  try {
    await getApiClient().delete(endpoints.mediaDelete(mediaId));
    return ok({ deleted: true });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S6: web returns {media: [...]}, unwrap to bare MediaAsset[] */
export async function getMediaAssets(entityType: string, entityId: string): Promise<ApiResult<MediaAsset[]>> {
  try {
    const response = await getApiClient().get("/media", { params: { entity_type: entityType, entity_id: entityId } });
    const body = response.data as { media?: MediaAsset[] };
    return ok(body.media ?? []);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export type UploadMediaParams = {
  entityType: EntityType;
  entityId: string;
  fileUri: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  mediaType: MediaType;
  durationSeconds?: number;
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
      media_type: params.mediaType,
      width: params.width,
      height: params.height,
      duration_seconds: params.durationSeconds,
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
    // React Native's FormData file part support is unreliable across
    // Expo SDK / native build combinations (errors like "Unsupported
    // FormData part" / "Unrecognized FormData part").  Instead, read
    // the file as base64 via expo-file-system and send it to Cloudinary
    // as a data URL string inside FormData — Cloudinary accepts data
    // URLs for the `file` field.  String FormData parts are always
    // handled correctly by the RN networking layer.
    const base64 = await FileSystem.readAsStringAsync(params.fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const dataUrl = `data:${params.mimeType};base64,${base64}`;

    const formData = new FormData();
    formData.append("file", dataUrl);
    if (uploadUrl.signature) formData.append("signature", uploadUrl.signature);
    if (uploadUrl.timestamp != null) formData.append("timestamp", String(uploadUrl.timestamp));
    if (uploadUrl.apiKey) formData.append("api_key", uploadUrl.apiKey);
    if (uploadUrl.folder) formData.append("folder", uploadUrl.folder);
    if (uploadUrl.publicId) formData.append("public_id", uploadUrl.publicId);

    // Report 0% progress start
    params.onProgress?.(0);

    const uploadResponse = await fetch(uploadUrl.uploadUrl, {
      method: uploadUrl.uploadMethod,
      body: formData,
      // Don't set Content-Type — fetch sets multipart/form-data boundary automatically.
      headers: Object.fromEntries(
        Object.entries(uploadUrl.headers).filter(([k]) => k.toLowerCase() !== "content-type"),
      ),
    });

    // Report 100% progress done
    params.onProgress?.(1);

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      return {
        ok: false,
        data: null,
        error: {
          code: "upload.failed",
          message: `Upload failed with status ${uploadResponse.status}: ${errorText.slice(0, 200)}`,
          statusCode: uploadResponse.status,
        },
      };
    }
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
/** MU-5: Set a media asset as primary via PATCH /api/media/[id] */
export async function setPrimaryMedia(mediaId: string): Promise<ApiResult<{ updated: boolean }>> {
  try {
    await getApiClient().patch(endpoints.mediaSetPrimary(mediaId), { action: "set_primary" });
    return ok({ updated: true });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** MU-5: Reorder media assets via POST /api/media/reorder */
export async function reorderMedia(
  entityType: EntityType,
  entityId: string,
  orderedMediaIds: string[],
): Promise<ApiResult<{ updated: boolean }>> {
  try {
    // NF-05 fix: web route is PATCH, not POST.
    await getApiClient().patch(endpoints.mediaReorder, {
      entity: { entity_type: entityType, entity_id: entityId },
      ordered_media_ids: orderedMediaIds,
    });
    return ok({ updated: true });
  } catch (error) {
    return fail(normaliseError(error));
  }
}