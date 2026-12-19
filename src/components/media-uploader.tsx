"use client";

import { useRef, useState, useCallback } from "react";
import { Upload } from "lucide-react";
import type { EntityType, MediaType, MediaAsset } from "@/types/media.types";
import { ALLOWED_MIME_TYPES, SIZE_LIMITS } from "@/types/media.types";
import { MediaPreviewGrid, type UploadItem } from "./media-preview-grid";
import styles from "./media-uploader.module.css";

type MediaUploaderProps = {
  entityType: EntityType;
  entityId: string;
  allowedMediaTypes?: readonly MediaType[];
  maxFiles?: number;
  onError?: (message: string) => void;
};

type UploadState = "idle" | "validating" | "uploading" | "confirming" | "completed" | "error";

type FileUploadState = {
  id: string;
  filename: string;
  mediaType: MediaType;
  state: UploadState;
  progress: number;
  error?: string;
  storagePath?: string;
};

function classifyMediaType(mimeType: string): MediaType | null {
  for (const type of ["image", "video", "document"] as MediaType[]) {
    if (ALLOWED_MIME_TYPES[type].includes(mimeType)) return type;
  }
  return null;
}

type UploadParams = {
  uploadUrl: string;
  storagePath: string;
  signature?: string;
  timestamp?: number;
  apiKey?: string;
  folder?: string;
  publicId?: string;
};

function uploadFile(
  params: UploadParams,
  file: File,
  onProgress: (percent: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", params.uploadUrl);

    const formData = new FormData();
    formData.append("file", file);
    if (params.folder) formData.append("folder", params.folder);
    if (params.publicId) formData.append("public_id", params.publicId);
    if (params.apiKey) formData.append("api_key", params.apiKey);
    if (params.timestamp !== undefined) formData.append("timestamp", String(params.timestamp));
    if (params.signature) formData.append("signature", params.signature);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Upload failed (${xhr.status})`));
    };

    xhr.onerror = () => reject(new Error("Upload network error"));
    xhr.send(formData);
  });
}

export function MediaUploader({
  entityType,
  entityId,
  allowedMediaTypes = ["image", "video", "document"],
  maxFiles = 15,
  onError,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [uploads, setUploads] = useState<FileUploadState[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const acceptString = allowedMediaTypes
    .flatMap((type) => ALLOWED_MIME_TYPES[type])
    .join(",");

  const fetchExistingMedia = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/media?entity_type=${entityType}&entity_id=${entityId}`,
      );
      if (response.ok) {
        const data = (await response.json()) as { media: MediaAsset[] };
        setAssets(data.media);
      }
    } catch {
      // Existing media fetch is best-effort
    }
  }, [entityType, entityId]);

  useState(() => {
    void fetchExistingMedia();
  });

  const updateUpload = useCallback((id: string, patch: Partial<FileUploadState>) => {
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  }, []);

  const processFile = useCallback(
    async (file: File) => {
      const mediaType = classifyMediaType(file.type);
      if (!mediaType) {
        onError?.(`Unsupported file type: ${file.type}`);
        return;
      }
      if (!allowedMediaTypes.includes(mediaType)) {
        onError?.(`File type ${mediaType} not allowed here`);
        return;
      }
      if (file.size > SIZE_LIMITS[mediaType]) {
        onError?.(`File too large (max ${SIZE_LIMITS[mediaType] / (1024 * 1024)}MB for ${mediaType})`);
        return;
      }

      const uploadId = crypto.randomUUID();
      setUploads((prev) => [
        ...prev,
        { id: uploadId, filename: file.name, mediaType, state: "validating", progress: 0 },
      ]);

      try {
        const urlResponse = await fetch("/api/media/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity: { entity_type: entityType, entity_id: entityId },
            file: {
              filename: file.name,
              mime_type: file.type,
              size_bytes: file.size,
              media_type: mediaType,
            },
          }),
        });

        if (!urlResponse.ok) {
          const err = (await urlResponse.json()) as { error: string };
          updateUpload(uploadId, { state: "error", error: err.error });
          return;
        }

        const urlData = (await urlResponse.json()) as UploadParams;

        updateUpload(uploadId, { state: "uploading", progress: 0, storagePath: urlData.storagePath });

        await uploadFile(urlData, file, (percent) => {
          updateUpload(uploadId, { progress: percent });
        });

        updateUpload(uploadId, { state: "confirming", progress: 100 });

        const confirmResponse = await fetch("/api/media/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            entity: { entity_type: entityType, entity_id: entityId },
            storage_path: urlData.storagePath,
          }),
        });

        if (!confirmResponse.ok) {
          const err = (await confirmResponse.json()) as { error: string };
          updateUpload(uploadId, { state: "error", error: err.error });
          return;
        }

        const confirmData = (await confirmResponse.json()) as { asset: MediaAsset };
        setAssets((prev) => [...prev, confirmData.asset]);
        setUploads((prev) => prev.filter((u) => u.id !== uploadId));
      } catch (err) {
        updateUpload(uploadId, {
          state: "error",
          error: err instanceof Error ? err.message : "Upload failed",
        });
      }
    },
    [entityType, entityId, allowedMediaTypes, onError, updateUpload],
  );

  const handleFileSelect = useCallback(
    (files: FileList) => {
      const fileArray = Array.from(files);
      if (assets.length + uploads.length + fileArray.length > maxFiles) {
        onError?.(`Maximum ${maxFiles} files allowed`);
        return;
      }
      for (const file of fileArray) {
        void processFile(file);
      }
    },
    [assets.length, uploads.length, maxFiles, processFile, onError],
  );

  const handleRemove = useCallback(async (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
    setUploads((prev) => prev.filter((u) => u.id !== id));
    await fetch(`/api/media/${id}`, { method: "DELETE" });
  }, []);

  const handleSetPrimary = useCallback(async (id: string) => {
    await fetch(`/api/media/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_primary" }),
    });
    setAssets((prev) =>
      prev.map((a) => ({ ...a, isPrimary: a.id === id })),
    );
  }, []);

  const handleRetry = useCallback(
    (id: string) => {
      const upload = uploads.find((u) => u.id === id);
      if (!upload) return;
      setUploads((prev) => prev.filter((u) => u.id !== id));
    },
    [uploads],
  );

  const uploadingItems: UploadItem[] = uploads.map((u) => ({
    id: u.id,
    filename: u.filename,
    mediaType: u.mediaType,
    progress: u.progress,
    error: u.error,
    isUploading: u.state === "uploading" || u.state === "validating" || u.state === "confirming",
  }));

  return (
    <div className={styles.uploader}>
      <label
        className={`${styles.trigger} ${isDragOver ? styles.dragOver : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          if (e.dataTransfer.files.length > 0) {
            handleFileSelect(e.dataTransfer.files);
          }
        }}
      >
        <Upload className={styles.triggerIcon} aria-hidden="true" />
        <span className={styles.triggerText}>Upload media</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={acceptString}
          className={styles.hiddenInput}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFileSelect(e.target.files);
              e.target.value = "";
            }
          }}
        />
      </label>

      <MediaPreviewGrid
        assets={assets}
        uploadingItems={uploadingItems}
        onRemove={handleRemove}
        onSetPrimary={handleSetPrimary}
        onRetry={handleRetry}
        entityType={entityType}
      />
    </div>
  );
}