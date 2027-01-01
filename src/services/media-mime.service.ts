import type { StorageAdapter } from "@/lib/storage/storage-adapter.types";
import type { ConfirmResult } from "@/types/media.types";
import { ALLOWED_MIME_TYPES } from "@/types/media.types";
import type { MediaType } from "@/types/media.types";

export type MimeVerificationResult = {
  verified: boolean;
  reportedMimeType: string;
  reason?: string;
};

/**
 * Cross-checks the provider-reported content type against the allowed list.
 * Rejects disguised executables. Trusts the provider-reported format as the
 * source of truth — a JPEG saved as .png is accepted; the reportedMimeType
 * is stored in entity_media so the correct format is persisted.
 * Pure function — no DB, no side effects. The caller must obtain the
 * ConfirmResult from adapter.confirmUpload() once and pass it in, so that
 * the provider metadata is fetched only once per confirmation.
 */
export async function verifyMimeType(
  adapter: StorageAdapter,
  storagePath: string,
  declaredMediaType: MediaType,
  declaredMimeType: string,
  confirmResult: ConfirmResult,
): Promise<MimeVerificationResult> {
  const reportedContentType = confirmResult.contentType.toLowerCase();

  const allowedMimes = ALLOWED_MIME_TYPES[declaredMediaType];
  if (!allowedMimes.includes(reportedContentType)) {
    return {
      verified: false,
      reportedMimeType: reportedContentType,
      reason: `Provider reported content type "${reportedContentType}" is not allowed for media type "${declaredMediaType}"`,
    };
  }

  return {
    verified: true,
    reportedMimeType: reportedContentType,
  };
}