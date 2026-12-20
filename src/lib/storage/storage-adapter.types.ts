import type {
  EntityRef,
  FileMetadata,
  UploadUrlResponse,
  ConfirmResult,
  ThumbnailOptions,
} from "@/types/media.types";

/**
 * StorageAdapter — the stable contract between the application and an external
 * binary storage provider (Cloudinary, Cloudflare R2, etc.).
 *
 * This interface is the SOLE seam where provider choice happens. Switching
 * providers requires only a new implementation of this interface + an env var
 * change. API routes, UI components, media service, validation schemas, and DB
 * schema never reference a concrete provider.
 *
 * All operations are server-side only. Credentials are never exposed to the browser.
 */
export interface StorageAdapter {
  /** Provider identifier stored per asset for migration support (e.g. "cloudinary", "r2"). */
  readonly providerId: string;

  /**
   * Issue a signed/presigned upload URL for the client to PUT/POST the binary directly.
   * The binary never transits the Next.js server.
   * @throws MediaProviderError (502/503) on provider failure.
   */
  issueUploadUrl(entity: EntityRef, file: FileMetadata): Promise<UploadUrlResponse>;

  /**
   * Confirm that a binary was successfully uploaded to the provider and read its metadata.
   * @throws MediaProviderError (502/503) if the asset does not exist or the call fails.
   */
  confirmUpload(storagePath: string): Promise<ConfirmResult>;

  /**
   * Delete a binary from the provider. Idempotent — a missing asset is not an error.
   * @throws MediaProviderError (502/503) on provider failure (other than not-found).
   */
  deleteAsset(storagePath: string): Promise<void>;

  /**
   * Compose the public CDN URL for an asset. Pure function — no network call.
   * The optional `resourceType` override ("image" | "video" | "raw") selects the
   * CDN path segment; when omitted, the adapter infers it from the storage path.
   */
  getPublicUrl(storagePath: string, resourceType?: "image" | "video" | "raw"): string;

  /**
   * Compose a thumbnail URL with the requested dimensions. Pure function — no network call.
   * For providers without native transform, returns the full-resolution URL.
   * The optional `resourceType` override selects the CDN path segment.
   */
  getThumbnailUrl(
    storagePath: string,
    options: ThumbnailOptions,
    resourceType?: "image" | "video" | "raw",
  ): string;
}