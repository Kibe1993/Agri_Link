import * as ImagePicker from "expo-image-picker";
import type { FileMetadata, MediaType } from "@/types/media.types";
import { SIZE_LIMITS, ALLOWED_MIME_TYPES } from "@/types/media.types";

// Lazy-load expo-document-picker (native module — requires dev build rebuild)
let DocumentPicker: typeof import("expo-document-picker") | null = null;
try {
  DocumentPicker = require("expo-document-picker");
} catch {
  DocumentPicker = null;
}

export type PickedMedia = {
  uri: string;
  metadata: FileMetadata;
};

export type MediaPickerError = {
  code: string;
  message: string;
};

const MIME_FROM_URI: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

function inferMimeType(uri: string): string {
  const ext = uri.split(".").pop()?.toLowerCase() ?? "";
  return MIME_FROM_URI[ext] ?? "image/jpeg";
}

function inferFilename(uri: string): string {
  const parts = uri.split("/");
  return parts[parts.length - 1] ?? "upload.jpg";
}

/** MU-7: Client-side file size validation. */
function validateSize(
  sizeBytes: number,
  mediaType: MediaType,
): { ok: boolean; error?: MediaPickerError } {
  const limit = SIZE_LIMITS[mediaType];
  if (sizeBytes > limit) {
    const limitMb = (limit / (1024 * 1024)).toFixed(0);
    return {
      ok: false,
      error: {
        code: "picker.file_too_large",
        message: `File exceeds the ${limitMb} MB limit for ${mediaType}s`,
      },
    };
  }
  return { ok: true };
}

/** MU-7: Validate MIME type against allow-list. */
function validateMimeType(
  mimeType: string,
  mediaType: MediaType,
): { ok: boolean; error?: MediaPickerError } {
  const allowed = ALLOWED_MIME_TYPES[mediaType];
  if (!allowed.includes(mimeType)) {
    return {
      ok: false,
      error: {
        code: "picker.unsupported_type",
        message: `Unsupported file type: ${mimeType}`,
      },
    };
  }
  return { ok: true };
}

export async function pickFromGallery(
  maxSelection: number = 4,
): Promise<{ ok: boolean; media: PickedMedia[]; error?: MediaPickerError }> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (result.canceled) {
      return { ok: true, media: [] };
    }
    const media: PickedMedia[] = [];
    for (const asset of result.assets.slice(0, maxSelection)) {
      const mimeType = asset.mimeType ?? inferMimeType(asset.uri);
      const sizeBytes = asset.fileSize ?? 0;
      const sizeCheck = validateSize(sizeBytes, "image");
      if (!sizeCheck.ok) return { ok: false, media: [], error: sizeCheck.error };
      const mimeCheck = validateMimeType(mimeType, "image");
      if (!mimeCheck.ok) return { ok: false, media: [], error: mimeCheck.error };
      media.push({
        uri: asset.uri,
        metadata: {
          filename: inferFilename(asset.uri),
          mimeType,
          sizeBytes,
          mediaType: "image",
          width: asset.width,
          height: asset.height,
        },
      });
    }
    return { ok: true, media };
  } catch {
    return {
      ok: false,
      media: [],
      error: { code: "picker.gallery", message: "Could not pick images from gallery" },
    };
  }
}

export async function takePhoto(): Promise<{ ok: boolean; media: PickedMedia[]; error?: MediaPickerError }> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return {
        ok: false,
        media: [],
        error: { code: "picker.camera.permission", message: "Camera permission not granted" },
      };
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) {
      return { ok: true, media: [] };
    }
    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? inferMimeType(asset.uri);
    const sizeBytes = asset.fileSize ?? 0;
    const sizeCheck = validateSize(sizeBytes, "image");
    if (!sizeCheck.ok) return { ok: false, media: [], error: sizeCheck.error };
    const media: PickedMedia[] = [{
      uri: asset.uri,
      metadata: {
        filename: inferFilename(asset.uri),
        mimeType,
        sizeBytes,
        mediaType: "image",
        width: asset.width,
        height: asset.height,
      },
    }];
    return { ok: true, media };
  } catch {
    return {
      ok: false,
      media: [],
      error: { code: "picker.camera", message: "Could not take photo" },
    };
  }
}

/** MU-1: Pick a video from the gallery. */
export async function pickVideoFromGallery(): Promise<{ ok: boolean; media: PickedMedia[]; error?: MediaPickerError }> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsMultipleSelection: false,
      quality: 0.8,
    });
    if (result.canceled) {
      return { ok: true, media: [] };
    }
    const asset = result.assets[0];
    if (!asset) return { ok: true, media: [] };

    const mimeType = asset.mimeType ?? inferMimeType(asset.uri);
    const sizeBytes = asset.fileSize ?? 0;
    const sizeCheck = validateSize(sizeBytes, "video");
    if (!sizeCheck.ok) return { ok: false, media: [], error: sizeCheck.error };
    const mimeCheck = validateMimeType(mimeType, "video");
    if (!mimeCheck.ok) return { ok: false, media: [], error: mimeCheck.error };

    const media: PickedMedia[] = [{
      uri: asset.uri,
      metadata: {
        filename: inferFilename(asset.uri),
        mimeType,
        sizeBytes,
        mediaType: "video",
        durationSeconds: asset.duration ? Math.round(asset.duration / 1000) : undefined,
        width: asset.width,
        height: asset.height,
      },
    }];
    return { ok: true, media };
  } catch {
    return {
      ok: false,
      media: [],
      error: { code: "picker.video", message: "Could not pick video from gallery" },
    };
  }
}

/** MU-2: Pick a document (PDF, DOC, DOCX, XLSX). */
export async function pickDocument(): Promise<{ ok: boolean; media: PickedMedia[]; error?: MediaPickerError }> {
  if (!DocumentPicker) {
    return {
      ok: false,
      media: [],
      error: { code: "native.missing", message: "Document picker not available — rebuild native app" },
    };
  }
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: [...ALLOWED_MIME_TYPES.document],
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) {
      return { ok: true, media: [] };
    }
    const asset = result.assets[0];
    const mimeType = asset.mimeType ?? inferMimeType(asset.uri);
    const sizeBytes = asset.size ?? 0;
    const sizeCheck = validateSize(sizeBytes, "document");
    if (!sizeCheck.ok) return { ok: false, media: [], error: sizeCheck.error };
    const mimeCheck = validateMimeType(mimeType, "document");
    if (!mimeCheck.ok) return { ok: false, media: [], error: mimeCheck.error };

    const media: PickedMedia[] = [{
      uri: asset.uri,
      metadata: {
        filename: asset.name ?? inferFilename(asset.uri),
        mimeType,
        sizeBytes,
        mediaType: "document",
      },
    }];
    return { ok: true, media };
  } catch {
    return {
      ok: false,
      media: [],
      error: { code: "picker.document", message: "Could not pick document" },
    };
  }
}