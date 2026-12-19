"use client";

import { Star, X, RotateCw, FileText, Play, AlertCircle } from "lucide-react";
import type { MediaAsset } from "@/types/media.types";
import styles from "./media-item.module.css";

type MediaItemProps = {
  asset: MediaAsset;
  onRemove: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onRetry?: (id: string) => void;
  isUploading?: boolean;
  progress?: number;
  error?: string;
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaItem({
  asset,
  onRemove,
  onSetPrimary,
  onRetry,
  isUploading = false,
  progress,
  error,
}: MediaItemProps) {
  const showPrimaryButton = asset.mediaType !== "document" && !isUploading;

  return (
    <div className={styles.card}>
      <div className={styles.thumb}>
        {asset.mediaType === "image" && (
          <img
            src={asset.thumbnailUrl ?? asset.publicUrl}
            alt={asset.originalFilename}
            loading="lazy"
            className={styles.thumbImage}
          />
        )}
        {asset.mediaType === "video" && (
          <>
            {asset.thumbnailUrl ? (
              <img
                src={asset.thumbnailUrl}
                alt={asset.originalFilename}
                loading="lazy"
                className={styles.thumbImage}
              />
            ) : (
              <div className={styles.thumbImage} aria-hidden="true" />
            )}
            <Play className={styles.videoOverlay} aria-hidden="true" />
          </>
        )}
        {asset.mediaType === "document" && (
          <div className={styles.docIcon}>
            <FileText aria-hidden="true" />
            <span className={styles.docName}>{asset.originalFilename}</span>
            <span className={styles.docSize}>{formatSize(asset.sizeBytes)}</span>
          </div>
        )}

        {isUploading && (
          <div className={styles.progressOverlay}>
            <div
              className={styles.progressBar}
              style={progress != null ? { width: `${progress}%` } : undefined}
            />
          </div>
        )}

        {error && (
          <div className={styles.errorOverlay}>
            <AlertCircle className={styles.errorIcon} aria-hidden="true" />
            <span className={styles.errorText}>{error}</span>
            {onRetry && (
              <button
                type="button"
                className={styles.retryButton}
                onClick={() => onRetry(asset.id)}
                aria-label="Retry upload"
              >
                <RotateCw aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {!isUploading && !error && (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => onRemove(asset.id)}
            aria-label="Remove media"
          >
            <X aria-hidden="true" />
          </button>
          {showPrimaryButton && (
            <button
              type="button"
              className={`${styles.actionBtn} ${asset.isPrimary ? styles.actionBtnActive : ""}`}
              onClick={() => onSetPrimary(asset.id)}
              aria-label="Set as primary"
            >
              <Star aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}