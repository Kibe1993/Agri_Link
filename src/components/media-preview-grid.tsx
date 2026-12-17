"use client";

import { Upload } from "lucide-react";
import type { MediaAsset, EntityType, MediaType } from "@/types/media.types";
import { MediaItem } from "./media-item";
import styles from "./media-preview-grid.module.css";

export type UploadItem = {
  id: string;
  filename: string;
  mediaType: MediaType;
  progress?: number;
  error?: string;
  isUploading: boolean;
};

type MediaPreviewGridProps = {
  assets: MediaAsset[];
  uploadingItems: UploadItem[];
  onRemove: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onRetry: (id: string) => void;
  entityType: EntityType;
};

export function MediaPreviewGrid({
  assets,
  uploadingItems,
  onRemove,
  onSetPrimary,
  onRetry,
}: MediaPreviewGridProps) {
  if (assets.length === 0 && uploadingItems.length === 0) {
    return (
      <div className={styles.empty}>
        <Upload className={styles.emptyIcon} aria-hidden="true" />
        <span>No media yet</span>
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      {assets.map((asset) => (
        <MediaItem
          key={asset.id}
          asset={asset}
          onRemove={onRemove}
          onSetPrimary={onSetPrimary}
        />
      ))}
      {uploadingItems.map((item) => (
        <MediaItem
          key={item.id}
          asset={{
            id: item.id,
            entityType: "listing",
            entityId: "",
            mediaType: item.mediaType,
            mimeType: "",
            storageProvider: "",
            storagePath: "",
            providerPublicId: "",
            publicUrl: "",
            thumbnailUrl: null,
            displayOrder: 0,
            isPrimary: false,
            originalFilename: item.filename,
            sizeBytes: 0,
            durationSeconds: null,
            width: null,
            height: null,
            createdAt: "",
          }}
          onRemove={onRemove}
          onSetPrimary={onSetPrimary}
          onRetry={onRetry}
          isUploading={item.isUploading}
          progress={item.progress}
          error={item.error}
        />
      ))}
    </div>
  );
}