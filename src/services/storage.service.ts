/**
 * @deprecated Use media.service.ts instead. This module is retained for rollback
 * during the sellable_media transition and will be removed in a future migration.
 */

import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { fileMetadataSchema } from "@/schemas/listing.schema";
import type { FileMetadataInput } from "@/schemas/listing.schema";
import type { ListingImage } from "@/types/listing.types";
import type { Session } from "@/types/auth.types";
import type { UploadUrlResponse } from "@/types/storage.types";
import {
  ALLOWED_CONTENT_TYPES,
  MAX_FILE_SIZE,
  LISTING_IMAGES_BUCKET,
} from "@/types/storage.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import { getListingById } from "@/services/listing.service";
import type { Database } from "@/types/database.types";

type ListingImageInsert = Database["public"]["Tables"]["listing_image"]["Insert"];
type PendingUploadInsert = Database["public"]["Tables"]["pending_upload"]["Insert"];

function generateRandomStoragePath(listingId: string, extension: string): string {
  const random = crypto.randomUUID();
  return `${listingId}/${random}.${extension}`;
}

function getExtension(contentType: string): string {
  switch (contentType) {
    case "image/jpeg": return "jpg";
    case "image/png": return "png";
    case "image/webp": return "webp";
    default: return "jpg";
  }
}

export async function requestUploadUrl(
  session: Session,
  listingId: string,
  fileMetadata: FileMetadataInput,
): Promise<UploadUrlResponse> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = fileMetadataSchema.parse(fileMetadata);

  if (!ALLOWED_CONTENT_TYPES.includes(parsed.content_type)) {
    throw new AuthorizationError("Invalid file type. Allowed: JPEG, PNG, WebP", 422);
  }
  if (parsed.size > MAX_FILE_SIZE) {
    throw new AuthorizationError("File exceeds 5MB limit", 422);
  }

  await getListingById(session, listingId);

  const supabase = await getSupabaseAuthenticated();
  const extension = getExtension(parsed.content_type);
  const storagePath = generateRandomStoragePath(listingId, extension);

  const { data, error } = await supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .createSignedUploadUrl(storagePath);

  if (error || !data) {
    throw new Error(`Failed to create upload URL: ${error?.message ?? "unknown"}`);
  }

  const pendingInsert: PendingUploadInsert = {
    listing_id: listingId,
    profile_id: session.profile.id,
    storage_path: storagePath,
  };
  const { error: pendingError } = await supabase.from("pending_upload").insert(pendingInsert);
  if (pendingError) {
    throw new Error(`Failed to record pending upload: ${pendingError.message}`);
  }

  return {
    uploadUrl: data.signedUrl,
    storagePath,
    token: data.token ?? null,
  };
}

export async function confirmUpload(
  session: Session,
  listingId: string,
  storagePath: string,
): Promise<ListingImage> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  await getListingById(session, listingId);

  const supabase = await getSupabaseAuthenticated();
  const serviceClient = await getSupabaseServiceRole();

  const { data: pendingUpload, error: pendingError } = await supabase
    .from("pending_upload")
    .select("*")
    .eq("listing_id", listingId)
    .eq("profile_id", session.profile.id)
    .eq("storage_path", storagePath)
    .maybeSingle();

  if (pendingError || !pendingUpload) {
    throw new AuthorizationError("Upload path was not issued for this listing", 403);
  }

  const { data: fileList, error: listError } = await serviceClient.storage
    .from(LISTING_IMAGES_BUCKET)
    .list(storagePath.split("/")[0]!);

  if (listError) {
    throw new Error(`Failed to verify upload: ${listError.message}`);
  }

  const fileName = storagePath.split("/").slice(1).join("/");
  const objectExists = fileList?.some((f) => f.name === fileName) ?? false;
  if (!objectExists) {
    throw new NotFoundError("Uploaded file not found in storage");
  }

  await supabase
    .from("pending_upload")
    .delete()
    .eq("id", (pendingUpload as { id: string }).id);

  const { data: existingImages } = await supabase
    .from("listing_image")
    .select("*")
    .eq("listing_id", listingId);

  const imageCount = existingImages?.length ?? 0;

  const { data: urlData } = supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .getPublicUrl(storagePath);

  const imageUrl = urlData.publicUrl;
  const thumbnailPath = storagePath.replace(/\.([^.]+)$/, "-thumb.$1");
  const { data: thumbUrlData } = supabase.storage
    .from(LISTING_IMAGES_BUCKET)
    .getPublicUrl(thumbnailPath);

  const insertValue: ListingImageInsert = {
    listing_id: listingId,
    storage_path: storagePath,
    image_url: imageUrl,
    thumbnail_url: thumbUrlData.publicUrl,
    display_order: imageCount,
    is_primary: imageCount === 0,
  };

  const { data, error } = await supabase
    .from("listing_image")
    .insert(insertValue)
    .select("*")
    .single();

  if (error || !data) {
    await serviceClient.storage.from(LISTING_IMAGES_BUCKET).remove([storagePath]);
    throw new Error(`Failed to confirm upload: ${error?.message ?? "unknown"}`);
  }
  return data as ListingImage;
}

export async function deleteImage(session: Session, imageId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const serviceClient = await getSupabaseServiceRole();

  const { data: image, error: fetchError } = await supabase
    .from("listing_image")
    .select("*")
    .eq("id", imageId)
    .maybeSingle();

  if (fetchError || !image) throw new NotFoundError("Image not found");
  const listingImage = image as ListingImage;

  const { data: listing } = await supabase
    .from("listing")
    .select("seller_profile_id")
    .eq("id", listingImage.listing_id)
    .maybeSingle();

  if (!listing || (listing as { seller_profile_id: string }).seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this image", 403);
  }

  await serviceClient.storage.from(LISTING_IMAGES_BUCKET).remove([listingImage.storage_path]);

  const { error } = await supabase.from("listing_image").delete().eq("id", imageId);
  if (error) throw new Error(`Failed to delete image: ${error.message}`);

  if (listingImage.is_primary) {
    const { error: rpcError } = await serviceClient.rpc("promote_next_primary", {
      p_listing_id: listingImage.listing_id,
    });
    if (rpcError) {
      console.error("promote_next_primary.failed", { listingId: listingImage.listing_id, error: rpcError.message });
    }
  }
}

export async function setPrimaryImage(session: Session, imageId: string): Promise<void> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const serviceClient = await getSupabaseServiceRole();

  const { data: image } = await supabase
    .from("listing_image")
    .select("*")
    .eq("id", imageId)
    .maybeSingle();

  if (!image) throw new NotFoundError("Image not found");
  const listingImage = image as ListingImage;

  const { data: listing } = await supabase
    .from("listing")
    .select("seller_profile_id")
    .eq("id", listingImage.listing_id)
    .maybeSingle();

  if (!listing || (listing as { seller_profile_id: string }).seller_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this image", 403);
  }

  const { error: rpcError } = await serviceClient.rpc("promote_primary", {
    p_listing_id: listingImage.listing_id,
    p_image_id: imageId,
  });

  if (rpcError) throw new Error(`Failed to set primary image: ${rpcError.message}`);
}