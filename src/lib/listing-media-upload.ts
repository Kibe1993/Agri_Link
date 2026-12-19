import type { SelectedFile } from "@/components/listing-file-picker";

type UploadProgress = {
  fileIndex: number;
  fileName: string;
  percent: number;
  status: "uploading" | "done" | "error";
};

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  avi: "video/x-msvideo",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

function inferMimeType(file: File): string {
  if (file.type && file.type !== "application/octet-stream") {
    return file.type;
  }
  const dot = file.name.lastIndexOf(".");
  if (dot >= 0) {
    const ext = file.name.slice(dot + 1).toLowerCase();
    const inferred = EXT_TO_MIME[ext];
    if (inferred) return inferred;
  }
  return file.type || "application/octet-stream";
}

export async function uploadListingMedia(
  listingId: string,
  files: SelectedFile[],
  onProgress?: (progress: UploadProgress[]) => void,
): Promise<{ success: number; failed: number }> {
  const progress: UploadProgress[] = files.map((f, i) => ({
    fileIndex: i,
    fileName: f.file.name,
    percent: 0,
    status: "uploading",
  }));

  let success = 0;
  let failed = 0;

  for (let i = 0; i < files.length; i++) {
    const selected = files[i];
    if (!selected) continue;

    try {
      const uploadResult = await requestUploadUrl(listingId, selected);

      await uploadToProvider(uploadResult.uploadUrl, selected.file, uploadResult, (pct) => {
        progress[i] = { ...progress[i]!, percent: pct };
        onProgress?.([...progress]);
      });

      await confirmUpload(listingId, selected, uploadResult.storagePath, uploadResult.providerPublicId);

      progress[i] = { ...progress[i]!, percent: 100, status: "done" };
      onProgress?.([...progress]);
      success++;
    } catch (error) {
      console.error(`[uploadListingMedia] Failed for ${selected.file.name} —`, error);
      progress[i] = { ...progress[i]!, status: "error" };
      onProgress?.([...progress]);
      failed++;
    }
  }

  return { success, failed };
}

type UploadUrlResult = {
  uploadUrl: string;
  storagePath: string;
  providerPublicId: string;
  uploadMethod: string;
  headers: Record<string, string>;
  signature?: string;
  timestamp?: number;
  apiKey?: string;
  folder?: string;
  publicId?: string;
  uploadPreset?: string;
};

async function requestUploadUrl(
  listingId: string,
  selected: SelectedFile,
): Promise<UploadUrlResult> {
  const mimeType = inferMimeType(selected.file);
  console.info("[cloudinary-upload] Requesting upload URL", {
    listingId,
    fileName: selected.file.name,
    fileType: selected.file.type,
    inferredMimeType: mimeType,
    fileSize: selected.file.size,
    mediaType: selected.mediaType,
  });
  const response = await fetch("/api/media/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      entity: { entity_type: "listing", entity_id: listingId },
      file: {
        filename: selected.file.name,
        mime_type: mimeType,
        size_bytes: selected.file.size,
        media_type: selected.mediaType,
      },
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    console.error("[cloudinary-upload] Failed to get upload URL", { status: response.status, data });
    throw new Error(data.error ?? "Failed to get upload URL");
  }
  const result = (await response.json()) as UploadUrlResult;
  console.info("[cloudinary-upload] Got upload URL", {
    uploadUrl: result.uploadUrl,
    storagePath: result.storagePath,
    hasSignature: !!result.signature,
    hasApiKey: !!result.apiKey,
    timestamp: result.timestamp,
    folder: result.folder,
    publicId: result.publicId,
    uploadPreset: result.uploadPreset,
  });
  return result;
}

async function uploadToProvider(
  uploadUrl: string,
  file: File,
  params: UploadUrlResult,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    });
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else {
        const body = xhr.responseText?.slice(0, 300) ?? "";
        reject(new Error(`Upload failed with status ${xhr.status}: ${body}`));
      }
    });
    xhr.addEventListener("error", () => {
      const status = xhr.status;
      const body = xhr.responseText?.slice(0, 300) ?? "";
      reject(new Error(`Upload network error (status=${status}, url=${uploadUrl}): ${body}`));
    });
    xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));

    const formData = new FormData();
    formData.append("file", file);
    if (params.folder) formData.append("folder", params.folder);
    if (params.publicId) formData.append("public_id", params.publicId);
    if (params.uploadPreset) formData.append("upload_preset", params.uploadPreset);

    if (params.apiKey) formData.append("api_key", params.apiKey);
    if (params.timestamp !== undefined) formData.append("timestamp", String(params.timestamp));
    if (params.signature) formData.append("signature", params.signature);

    console.info("[cloudinary-upload] Sending to Cloudinary", {
      uploadUrl,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      folder: params.folder,
      publicId: params.publicId,
      hasSignature: !!params.signature,
      hasApiKey: !!params.apiKey,
      timestamp: params.timestamp,
      uploadPreset: params.uploadPreset,
      formDataFields: [...formData.keys()].filter((k) => k !== "file"),
    });

    xhr.open("POST", uploadUrl);
    xhr.send(formData);
  });
}

async function confirmUpload(
  listingId: string,
  selected: SelectedFile,
  storagePath: string,
  providerPublicId: string,
): Promise<void> {
  const mimeType = inferMimeType(selected.file);
  const response = await fetch("/api/media/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      entity: { entity_type: "listing", entity_id: listingId },
      file: {
        filename: selected.file.name,
        mime_type: mimeType,
        size_bytes: selected.file.size,
        media_type: selected.mediaType,
      },
      storage_path: storagePath,
      provider_public_id: providerPublicId,
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to confirm upload");
  }
}