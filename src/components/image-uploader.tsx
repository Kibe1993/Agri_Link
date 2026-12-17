"use client";

/**
 * @deprecated Use MediaUploader instead. This component is retained for rollback
 * during the sellable_media transition and will be removed in a future migration.
 */

import { useState, useCallback, useEffect } from "react";
import NextImage from "next/image";
import { Upload, X, Star, AlertCircle } from "lucide-react";
import type { ListingImage } from "@/types/listing.types";
import {
  ALLOWED_CONTENT_TYPES,
  MAX_FILE_SIZE,
  MIN_DIMENSION,
  MAX_DIMENSION,
} from "@/types/storage.types";
import styles from "./image-uploader.module.css";

type Props = {
  listingId: string;
};

type UploadState = {
  id: string;
  file: File;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
  image?: ListingImage;
};

export function ImageUploader({ listingId }: Props) {
  const [uploads, setUploads] = useState<UploadState[]>([]);
  const [images, setImages] = useState<ListingImage[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadImages = useCallback(async () => {
    try {
      const res = await fetch(`/api/listings/${listingId}/images`);
      if (res.ok) {
        const data = (await res.json()) as { images: ListingImage[] };
        setImages(data.images);
      }
    } catch {
      setLoadError("Failed to load images");
    }
  }, [listingId]);

  useEffect(() => {
    void loadImages();
  }, [loadImages]);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const validFiles: File[] = [];
    for (const file of Array.from(files)) {
      const error = await validateFile(file);
      if (error) {
        const uploadId = crypto.randomUUID();
        setUploads((prev) => [...prev, { id: uploadId, file, progress: 0, status: "error", error }]);
        continue;
      }
      validFiles.push(file);
    }

    for (const file of validFiles) {
      await uploadFile(file);
    }
  }

  async function validateFile(file: File): Promise<string | null> {
    if (!ALLOWED_CONTENT_TYPES.includes(file.type as typeof ALLOWED_CONTENT_TYPES[number])) {
      return "Invalid file type. Use JPEG, PNG, or WebP.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "File exceeds 5MB limit.";
    }
    try {
      const dimensions = await getImageDimensions(file);
      if (dimensions.width < MIN_DIMENSION || dimensions.height < MIN_DIMENSION) {
        return `Image must be at least ${MIN_DIMENSION}×${MIN_DIMENSION} pixels.`;
      }
      if (dimensions.width > MAX_DIMENSION || dimensions.height > MAX_DIMENSION) {
        return `Image must be at most ${MAX_DIMENSION}×${MAX_DIMENSION} pixels.`;
      }
    } catch {
      return "Could not read image dimensions.";
    }
    return null;
  }

  function getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Failed to load image"));
      };
      img.src = url;
    });
  }

  async function uploadFile(file: File) {
    const uploadId = crypto.randomUUID();
    setUploads((prev) => [...prev, { id: uploadId, file, progress: 0, status: "uploading" }]);

    try {
      const metaRes = await fetch(`/api/listings/${listingId}/images`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          content_type: file.type,
          size: file.size,
        }),
      });
      if (!metaRes.ok) {
        const body = await metaRes.json();
        throw new Error(body.error ?? "Failed to get upload URL");
      }

      const { uploadUrl, storagePath } = (await metaRes.json()) as {
        uploadUrl: string;
        storagePath: string;
      };

      await uploadWithProgress(uploadUrl, file, (progress) => {
        setUploads((prev) =>
          prev.map((u) => (u.id === uploadId ? { ...u, progress } : u)),
        );
      });

      const confirmRes = await fetch(`/api/listings/${listingId}/images`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storage_path: storagePath }),
      });
      if (!confirmRes.ok) throw new Error("Failed to confirm upload");

      const { image } = (await confirmRes.json()) as { image: ListingImage };
      setUploads((prev) =>
        prev.map((u) => (u.id === uploadId ? { ...u, status: "done", image } : u)),
      );
      await loadImages();
    } catch (error) {
      setUploads((prev) =>
        prev.map((u) =>
          u.id === uploadId
            ? { ...u, status: "error", error: error instanceof Error ? error.message : "Upload failed" }
            : u,
        ),
      );
    }
  }

  function uploadWithProgress(
    url: string,
    file: File,
    onProgress: (progress: number) => void,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      xhr.setRequestHeader("Content-Type", file.type);

      if (xhr.upload) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded / event.total) * 100);
            onProgress(progress);
          }
        };
      }

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve();
        } else {
          reject(new Error("Upload failed"));
        }
      };

      xhr.onerror = () => reject(new Error("Upload failed"));
      xhr.send(file);
    });
  }

  async function retryUpload(uploadId: string) {
    const entry = uploads.find((u) => u.id === uploadId);
    if (!entry) return;
    setUploads((prev) => prev.filter((u) => u.id !== uploadId));
    await uploadFile(entry.file);
  }

  async function deleteImage(imageId: string) {
    try {
      const res = await fetch(`/api/listings/${listingId}/images/${imageId}`, {
        method: "DELETE",
      });
      if (res.ok) await loadImages();
    } catch {
      setLoadError("Failed to delete image");
    }
  }

  async function setPrimary(imageId: string) {
    try {
      await fetch(`/api/listings/${listingId}/images/${imageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_primary" }),
      });
      await loadImages();
    } catch {
      setLoadError("Failed to set primary image");
    }
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Upload images</h2>
      <p className={styles.hint}>
        JPEG, PNG, or WebP. Max 5MB per image. Up to 10 images.
      </p>

      <label className={styles.dropzone}>
        <Upload className={styles.uploadIcon} />
        <span className={styles.dropzoneText}>Click to select images</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className={styles.fileInput}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </label>

      {uploads.length > 0 && (
        <div className={styles.uploadList}>
          {uploads.map((u) => (
            <div key={u.id} className={styles.uploadItem}>
              <span className={styles.fileName}>{u.file.name}</span>
              {u.status === "uploading" && (
                <span className={styles.progress}>{u.progress}%</span>
              )}
              {u.status === "error" && (
                <button
                  type="button"
                  className={styles.retryButton}
                  onClick={() => retryUpload(u.id)}
                >
                  <AlertCircle className={styles.errorIcon} />
                  Tap to retry
                </button>
              )}
              {u.status === "done" && <span className={styles.done}>Done</span>}
            </div>
          ))}
        </div>
      )}

      {images.length > 0 && (
        <div className={styles.imageGrid}>
          {images.map((img) => (
            <div key={img.id} className={styles.imageCard}>
              {img.thumbnail_url && (
                <NextImage
                  src={img.thumbnail_url}
                  alt="Listing image"
                  width={100}
                  height={100}
                  className={styles.thumbnail}
                />
              )}
              {img.is_primary && (
                <span className={styles.primaryBadge}>
                  <Star className={styles.starIcon} />
                  Primary
                </span>
              )}
              <div className={styles.imageActions}>
                {!img.is_primary && (
                  <button
                    type="button"
                    className={styles.iconButton}
                    onClick={() => setPrimary(img.id)}
                    title="Set as primary"
                    aria-label="Set as primary image"
                  >
                    <Star className={styles.starIcon} aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => deleteImage(img.id)}
                  title="Delete"
                  aria-label="Delete image"
                >
                  <X className={styles.xIcon} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {loadError && <span className={styles.error}>{loadError}</span>}
    </div>
  );
}