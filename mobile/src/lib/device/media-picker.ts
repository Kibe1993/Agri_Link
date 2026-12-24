import * as ImagePicker from "expo-image-picker";
import type { FileMetadata } from "@/types/media.types";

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
};

function inferMimeType(uri: string): string {
  const ext = uri.split(".").pop()?.toLowerCase() ?? "";
  return MIME_FROM_URI[ext] ?? "image/jpeg";
}

function inferFilename(uri: string): string {
  const parts = uri.split("/");
  return parts[parts.length - 1] ?? "upload.jpg";
}

export async function pickFromGallery(maxSelection: number = 4): Promise<{ ok: boolean; media: PickedMedia[]; error?: MediaPickerError }> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });
    if (result.canceled) {
      return { ok: true, media: [] };
    }
    const media = result.assets.slice(0, maxSelection).map((asset): PickedMedia => ({
      uri: asset.uri,
      metadata: {
        filename: inferFilename(asset.uri),
        mimeType: asset.mimeType ?? inferMimeType(asset.uri),
        sizeBytes: asset.fileSize ?? 0,
        mediaType: "image",
        width: asset.width,
        height: asset.height,
      },
    }));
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
    const media: PickedMedia[] = [{
      uri: asset.uri,
      metadata: {
        filename: inferFilename(asset.uri),
        mimeType: asset.mimeType ?? inferMimeType(asset.uri),
        sizeBytes: asset.fileSize ?? 0,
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