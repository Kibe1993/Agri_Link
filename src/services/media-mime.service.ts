import type { StorageAdapter } from "@/lib/storage/storage-adapter.types";
import type { ConfirmResult } from "@/types/media.types";
import { ALLOWED_MIME_TYPES, ALLOWED_EXTENSIONS } from "@/types/media.types";
import type { MediaType } from "@/types/media.types";

export type MimeVerificationResult = {
  verified: boolean;
  reportedMimeType: string;
  reason?: string;
};

function extFromPath(storagePath: string): string {
  const dot = storagePath.lastIndexOf(".");
  return dot >= 0 ? storagePath.slice(dot).toLowerCase() : "";
}

/**
 * Cross-checks the provider-reported content type against the declared MIME
 * and the file extension. Rejects disguised executables.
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
  const ext = extFromPath(storagePath);

  const allowedMimes = ALLOWED_MIME_TYPES[declaredMediaType];
  if (!allowedMimes.includes(reportedContentType)) {
    return {
      verified: false,
      reportedMimeType: reportedContentType,
      reason: `Provider reported content type "${reportedContentType}" is not allowed for media type "${declaredMediaType}"`,
    };
  }

  if (reportedContentType !== declaredMimeType.toLowerCase()) {
    return {
      verified: false,
      reportedMimeType: reportedContentType,
      reason: `Declared MIME "${declaredMimeType}" does not match provider-reported "${reportedContentType}"`,
    };
  }

  const allowedExts = ALLOWED_EXTENSIONS[declaredMediaType];
  if (ext && !allowedExts.includes(ext)) {
    return {
      verified: false,
      reportedMimeType: reportedContentType,
      reason: `File extension "${ext}" is not allowed for media type "${declaredMediaType}"`,
    };
  }

  return {
    verified: true,
    reportedMimeType: reportedContentType,
  };
}