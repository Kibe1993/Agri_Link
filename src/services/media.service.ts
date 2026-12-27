import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type {
  EntityRef,
  FileMetadata,
  MediaAsset,
  MediaType,
  UploadUrlResponse,
} from "@/types/media.types";
import { MediaValidationError, MediaProviderError } from "@/types/media.types";
import { getStorageAdapter } from "@/lib/storage/storage-adapter.factory";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { verifyEntityOwnership } from "./media-ownership.service";
import { verifyMimeType } from "./media-mime.service";
import { logInfo, logError } from "@/lib/logger";
import { enqueueStorageOrphan } from "./storage-orphan.service";
import { COUNT_LIMITS, COUNT_LIMIT_TOTAL, SIZE_LIMITS } from "@/types/media.types";

type EntityMediaRow = {
  id: string;
  entity_type: string;
  entity_id: string;
  media_type: string;
  mime_type: string;
  storage_provider: string;
  storage_path: string;
  provider_public_id: string;
  public_url: string;
  thumbnail_url: string | null;
  display_order: number;
  is_primary: boolean;
  original_filename: string;
  size_bytes: number;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  created_at: string;
};

function rowToAsset(row: EntityMediaRow): MediaAsset {
  return {
    id: row.id,
    entityType: row.entity_type as MediaAsset["entityType"],
    entityId: row.entity_id,
    mediaType: row.media_type as MediaType,
    mimeType: row.mime_type,
    storageProvider: row.storage_provider,
    storagePath: row.storage_path,
    providerPublicId: row.provider_public_id,
    publicUrl: row.public_url,
    thumbnailUrl: row.thumbnail_url,
    displayOrder: row.display_order,
    isPrimary: row.is_primary,
    originalFilename: row.original_filename,
    sizeBytes: Number(row.size_bytes),
    durationSeconds: row.duration_seconds,
    width: row.width,
    height: row.height,
    createdAt: row.created_at,
  };
}

async function checkCountLimits(entity: EntityRef, mediaType: MediaType): Promise<void> {
  const supabase = await getSupabaseAuthenticated();
  const { count } = await supabase
    .from("entity_media")
    .select("id", { count: "exact", head: true })
    .eq("entity_type", entity.entityType)
    .eq("entity_id", entity.entityId)
    .eq("media_type", mediaType);

  if (count !== null && count >= COUNT_LIMITS[mediaType]) {
    throw new MediaValidationError(`${mediaType} limit (${COUNT_LIMITS[mediaType]}) reached for this entity`);
  }

  const { count: totalCount } = await supabase
    .from("entity_media")
    .select("id", { count: "exact", head: true })
    .eq("entity_type", entity.entityType)
    .eq("entity_id", entity.entityId);

  if (totalCount !== null && totalCount >= COUNT_LIMIT_TOTAL) {
    throw new MediaValidationError(`Total media limit (${COUNT_LIMIT_TOTAL}) reached for this entity`);
  }
}

export async function requestMediaUploadUrl(
  session: Session,
  entity: EntityRef,
  file: FileMetadata,
): Promise<UploadUrlResponse> {
  await verifyEntityOwnership(session, entity);
  await checkCountLimits(entity, file.mediaType);

  const adapter = getStorageAdapter();
  const response = await adapter.issueUploadUrl(entity, file);

  const supabase = await getSupabaseAuthenticated();
  const { error } = await supabase.from("pending_media_upload").insert({
    entity_type: entity.entityType,
    entity_id: entity.entityId,
    profile_id: session.profile!.id,
    storage_path: response.storagePath,
    media_type: file.mediaType,
    mime_type: file.mimeType,
    storage_provider: adapter.providerId,
  });

  if (error) {
    logError("media.upload.pending_insert_failed", {
      entity_type: entity.entityType,
      entity_id: entity.entityId,
      error: error.message,
    });
    throw new MediaValidationError("Failed to initiate upload");
  }

  logInfo("media.upload.started", {
    entity_type: entity.entityType,
    entity_id: entity.entityId,
    media_type: file.mediaType,
    storage_provider: adapter.providerId,
  });

  return response;
}

export async function confirmMediaUpload(
  session: Session,
  entity: EntityRef,
  storagePath: string,
): Promise<MediaAsset> {
  await verifyEntityOwnership(session, entity);

  const supabase = await getSupabaseAuthenticated();
  const { data: pending, error: pendingError } = await supabase
    .from("pending_media_upload")
    .select("*")
    .eq("storage_path", storagePath)
    .maybeSingle();

  if (pendingError || !pending) {
    throw new MediaValidationError("No pending upload found for this storage path");
  }

  const pendingRow = pending as {
    media_type: string;
    mime_type: string;
    storage_provider: string;
  };

  const adapter = getStorageAdapter();

  const confirm = await adapter.confirmUpload(storagePath);

  // NF-10 fix: Re-verify file size at confirmation time. The client claims
  // a size during upload initiation, but the actual uploaded file could be
  // larger. The storage adapter returns the real byte count from the provider.
  const sizeLimit = SIZE_LIMITS[pendingRow.media_type as MediaType] ?? SIZE_LIMITS.image;
  if (confirm.bytes > sizeLimit) {
    await adapter.deleteAsset(storagePath).catch(() => {});
    const limitMB = (sizeLimit / (1024 * 1024)).toFixed(0);
    throw new MediaValidationError(
      `File size ${(confirm.bytes / (1024 * 1024)).toFixed(1)}MB exceeds the ${limitMB}MB limit for ${pendingRow.media_type}`,
    );
  }

  const mimeResult = await verifyMimeType(
    adapter,
    storagePath,
    pendingRow.media_type as MediaType,
    pendingRow.mime_type,
    confirm,
  );

  if (!mimeResult.verified) {
    await adapter.deleteAsset(storagePath).catch(() => {});
    throw new MediaValidationError(mimeResult.reason ?? "MIME verification failed");
  }

  const RESOURCE_TYPE_MAP: Record<string, "image" | "video" | "raw"> = {
    image: "image",
    video: "video",
    document: "raw",
  };
  const resourceType = RESOURCE_TYPE_MAP[pendingRow.media_type] ?? "image";

  const publicUrl = adapter.getPublicUrl(storagePath, resourceType);
  const thumbnailUrl =
    resourceType === "video"
      ? adapter.getThumbnailUrl(storagePath, { width: 400, height: 400 }, resourceType)
      : confirm.width && confirm.height
        ? adapter.getThumbnailUrl(storagePath, { width: 400, height: 400 }, resourceType)
        : null;

  logInfo("media.public_url.resolved", {
    storage_path: storagePath,
    resource_type: resourceType,
    public_url: publicUrl,
    thumbnail_url: thumbnailUrl,
    media_type: pendingRow.media_type,
    storage_provider: adapter.providerId,
  });

  if (resourceType !== "raw") {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const head = await fetch(publicUrl, { method: "HEAD", signal: controller.signal });
      if (!head.ok) {
        await adapter.deleteAsset(storagePath).catch(() => {});
        throw new MediaValidationError(
          `Resolved media URL is not accessible (HTTP ${head.status}). Re-upload the media.`,
        );
      }
    } catch (err) {
      if (err instanceof MediaValidationError) throw err;
      await adapter.deleteAsset(storagePath).catch(() => {});
      throw new MediaValidationError(
        `Resolved media URL verification failed: ${err instanceof Error ? err.message : "timeout"}. Re-upload the media.`,
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  const { count: existingCount } = await supabase
    .from("entity_media")
    .select("id", { count: "exact", head: true })
    .eq("entity_type", entity.entityType)
    .eq("entity_id", entity.entityId);

  const isFirst = existingCount === 0;
  const isPrimary = isFirst && pendingRow.media_type !== "document";

  const { data: inserted, error: insertError } = await supabase
    .from("entity_media")
    .insert({
      entity_type: entity.entityType,
      entity_id: entity.entityId,
      media_type: pendingRow.media_type,
      mime_type: mimeResult.reportedMimeType,
      storage_provider: adapter.providerId,
      storage_path: storagePath,
      provider_public_id: storagePath,
      public_url: publicUrl,
      thumbnail_url: thumbnailUrl,
      is_primary: isPrimary,
      original_filename: storagePath.split("/").pop() ?? storagePath,
      size_bytes: confirm.bytes,
      duration_seconds: confirm.duration,
      width: confirm.width,
      height: confirm.height,
    })
    .select("*")
    .single();

  if (insertError || !inserted) {
    logError("media.upload.db_insert_failed", {
      storage_path: storagePath,
      error: insertError?.message,
    });
    await adapter.deleteAsset(storagePath).catch(() => {});
    throw new MediaValidationError("Failed to save media record");
  }

  await supabase.from("pending_media_upload").delete().eq("storage_path", storagePath);

  logInfo("media.upload.completed", {
    entity_type: entity.entityType,
    entity_id: entity.entityId,
    storage_path: storagePath,
  });

  return rowToAsset(inserted as EntityMediaRow);
}

export async function deleteMedia(session: Session, mediaId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { data, error } = await supabase
    .from("entity_media")
    .select("*")
    .eq("id", mediaId)
    .maybeSingle();

  if (error || !data) throw new NotFoundError("Media not found");
  const row = data as EntityMediaRow;

  await verifyEntityOwnership(session, {
    entityType: row.entity_type as EntityRef["entityType"],
    entityId: row.entity_id,
  });

  const adapter = getStorageAdapter();
  try {
    await adapter.deleteAsset(row.storage_path);
  } catch (err) {
    logError("media.delete.binary_failed", {
      storage_path: row.storage_path,
      error: err instanceof Error ? err.message : String(err),
    });
    await enqueueStorageOrphan({
      storagePath: row.storage_path,
      entityType: row.entity_type,
      entityId: row.entity_id,
    });
  }

  const { error: deleteError } = await supabase.from("entity_media").delete().eq("id", mediaId);
  if (deleteError) throw new MediaValidationError("Failed to delete media");

  if (row.is_primary) {
    const serviceRole = await getSupabaseServiceRole();
    await serviceRole.rpc("promote_next_entity_primary", {
      p_entity_type: row.entity_type,
      p_entity_id: row.entity_id,
      p_actor_profile_id: session.profile.id,
    });
  }

  logInfo("media.delete.completed", { media_id: mediaId });
}

export async function setPrimaryMedia(session: Session, mediaId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { data, error } = await supabase
    .from("entity_media")
    .select("*")
    .eq("id", mediaId)
    .maybeSingle();

  if (error || !data) throw new NotFoundError("Media not found");
  const row = data as EntityMediaRow;

  if (row.media_type === "document") {
    throw new MediaValidationError("Documents cannot be primary");
  }

  await verifyEntityOwnership(session, {
    entityType: row.entity_type as EntityRef["entityType"],
    entityId: row.entity_id,
  });

  const serviceRole = await getSupabaseServiceRole();
  await serviceRole.rpc("promote_entity_primary", {
    p_entity_type: row.entity_type,
    p_entity_id: row.entity_id,
    p_media_id: mediaId,
    p_actor_profile_id: session.profile.id,
  });
}

export async function reorderMedia(
  session: Session,
  entity: EntityRef,
  orderedMediaIds: string[],
): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  await verifyEntityOwnership(session, entity);
  const serviceRole = await getSupabaseServiceRole();
  await serviceRole.rpc("reorder_entity_media", {
    p_entity_type: entity.entityType,
    p_entity_id: entity.entityId,
    p_ordered_ids: orderedMediaIds,
    p_actor_profile_id: session.profile.id,
  });
}

export async function getEntityMedia(entity: EntityRef): Promise<MediaAsset[]> {
  const supabase = await getSupabaseAuthenticated();
  const { data, error } = await supabase
    .from("entity_media")
    .select("*")
    .eq("entity_type", entity.entityType)
    .eq("entity_id", entity.entityId)
    .order("display_order", { ascending: true });

  if (error) throw new MediaProviderError("Failed to fetch media");
  return (data as EntityMediaRow[]).map(rowToAsset);
}

export async function getEntityMediaPublic(entity: EntityRef): Promise<MediaAsset[]> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("entity_media")
    .select("*")
    .eq("entity_type", entity.entityType)
    .eq("entity_id", entity.entityId)
    .order("display_order", { ascending: true });

  if (error) throw new MediaProviderError("Failed to fetch media");
  return (data as EntityMediaRow[]).map(rowToAsset);
}
export async function requestProfileImageUploadUrl(
  session: Session,
  file: FileMetadata,
): Promise<UploadUrlResponse> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const adapter = getStorageAdapter();
  const entity: EntityRef = { entityType: "listing", entityId: `profile_${session.profile.id}` };
  return adapter.issueUploadUrl(entity, file);
}

export async function confirmProfileImageUpload(
  session: Session,
  storagePath: string,
): Promise<{ profileImageUrl: string }> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);

  const adapter = getStorageAdapter();
  const confirmResult = await adapter.confirmUpload(storagePath);
  if (!confirmResult.verified) {
    throw new MediaProviderError("Upload verification failed", 502);
  }

  const publicUrl = adapter.getPublicUrl(storagePath);
  const supabase = await getSupabaseAuthenticated();

  const { data: currentProfile } = await supabase
    .from("profile")
    .select("profile_image_url")
    .eq("id", session.profile.id)
    .maybeSingle();
  const oldImageUrl = (currentProfile as { profile_image_url: string | null } | null)?.profile_image_url ?? null;

  const { error } = await supabase
    .from("profile")
    .update({ profile_image_url: publicUrl })
    .eq("id", session.profile.id);

  if (error) {
    throw new MediaProviderError(`Failed to update profile image: ${error.message}`, 500);
  }

  if (oldImageUrl) {
    const oldStoragePathMatch = oldImageUrl.match(/\/upload\/(.+)$/);
    if (oldStoragePathMatch?.[1]) {
      try {
        await adapter.deleteAsset(oldStoragePathMatch[1]);
      } catch (err) {
        logError("Failed to delete old profile image", { error: err instanceof Error ? err.message : String(err) });
      }
    }
  }

  logInfo("Profile image updated", { profileId: session.profile.id, storagePath });
  return { profileImageUrl: publicUrl };
}