"use client";

import { useState, useCallback, useEffect } from "react";
import { Upload, X, Star, AlertCircle } from "lucide-react";
import type { ListingImage } from "@/types/listing.types";
import {
  ALLOWED_CONTENT_TYPES,
  MAX_FILE_SIZE,
} from "@/types/storage.types";
import styles from "./image-uploader.module.css";

type Props = {
  listingId: string;
};

type UploadState = {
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
      const error = validateFile(file);
      if (error) {
        setUploads((prev) => [...prev, { file, progress: 0, status: "error", error }]);
        continue;
      }
      validFiles.push(file);
    }

    for (const file of validFiles) {
      await uploadFile(file);
    }
  }

  function validateFile(file: File): string | null {
    if (!ALLOWED_CONTENT_TYPES.includes(file.type as typeof ALLOWED_CONTENT_TYPES[number])) {
      return "Invalid file type. Use JPEG, PNG, or WebP.";
    }
    if (file.size > MAX_FILE_SIZE) {
      return "File exceeds 5MB limit.";
    }
    return null;
  }

  async function uploadFile(file: File) {
    const uploadEntry: UploadState = { file, progress: 0, status: "uploading" };
    setUploads((prev) => [...prev, uploadEntry]);
    const index = uploads.length;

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

      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": file.type },
      });
      if (!uploadRes.ok) throw new Error("Upload failed");

      setUploads((prev) =>
        prev.map((u, i) => (i === index ? { ...u, progress: 100 } : u)),
      );

      const confirmRes = await fetch(`/api/listings/${listingId}/images`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storage_path: storagePath }),
      });
      if (!confirmRes.ok) throw new Error("Failed to confirm upload");

      const { image } = (await confirmRes.json()) as { image: ListingImage };
      setUploads((prev) =>
        prev.map((u, i) => (i === index ? { ...u, status: "done", image } : u)),
      );
      await loadImages();
    } catch (error) {
      setUploads((prev) =>
        prev.map((u, i) =>
          i === index
            ? { ...u, status: "error", error: error instanceof Error ? error.message : "Upload failed" }
            : u,
        ),
      );
    }
  }

  async function retryUpload(index: number) {
    const entry = uploads[index];
    if (!entry) return;
    setUploads((prev) => prev.filter((_, i) => i !== index));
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
          {uploads.map((u, i) => (
            <div key={i} className={styles.uploadItem}>
              <span className={styles.fileName}>{u.file.name}</span>
              {u.status === "uploading" && (
                <span className={styles.progress}>{u.progress}%</span>
              )}
              {u.status === "error" && (
                <button
                  type="button"
                  className={styles.retryButton}
                  onClick={() => retryUpload(i)}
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
                <img
                  src={img.thumbnail_url}
                  alt="Listing image"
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