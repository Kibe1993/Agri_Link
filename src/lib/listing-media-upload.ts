import type { SelectedFile } from "@/components/listing-file-picker";

type UploadProgress = {
  fileIndex: number;
  fileName: string;
  percent: number;
  status: "uploading" | "done" | "error";
};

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
  const response = await fetch("/api/media/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      entity: { entity_type: "listing", entity_id: listingId },
      file: {
        filename: selected.file.name,
        mime_type: selected.file.type,
        size_bytes: selected.file.size,
        media_type: selected.mediaType,
      },
    }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error ?? "Failed to get upload URL");
  }
  return (await response.json()) as UploadUrlResult;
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
      else reject(new Error(`Upload failed with status ${xhr.status}`));
    });
    xhr.addEventListener("error", () => reject(new Error("Upload failed")));
    xhr.addEventListener("abort", () => reject(new Error("Upload aborted")));

    const formData = new FormData();
    formData.append("file", file);
    if (params.folder) formData.append("folder", params.folder);
    if (params.publicId) formData.append("public_id", params.publicId);
    if (params.uploadPreset) formData.append("upload_preset", params.uploadPreset);
    if (params.apiKey) formData.append("api_key", params.apiKey);
    if (params.timestamp !== undefined) formData.append("timestamp", String(params.timestamp));
    if (params.signature) formData.append("signature", params.signature);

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
  const response = await fetch("/api/media/confirm", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      entity: { entity_type: "listing", entity_id: listingId },
      file: {
        filename: selected.file.name,
        mime_type: selected.file.type,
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