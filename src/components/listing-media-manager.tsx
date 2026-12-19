"use client";

import { useState, useEffect, useCallback } from "react";
import { Trash2, Star, Upload, FileText, Film, ImageIcon } from "lucide-react";
import type { MediaAsset } from "@/types/media.types";
import { ListingFilePicker, type SelectedFile } from "@/components/listing-file-picker";
import { uploadListingMedia } from "@/lib/listing-media-upload";
import styles from "./listing-media-manager.module.css";

type ListingMediaManagerProps = {
  listingId: string;
};

export function ListingMediaManager({ listingId }: ListingMediaManagerProps) {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchMedia = useCallback(async () => {
    try {
      const response = await fetch(
        `/api/media?entity_type=listing&entity_id=${listingId}`,
      );
      if (response.ok) {
        const data = (await response.json()) as { media: MediaAsset[] };
        setMedia(data.media);
      }
    } catch {
      // best-effort
    } finally {
      setLoaded(true);
    }
  }, [listingId]);

  useEffect(() => {
    let active = true;
    void (async () => {
      await fetchMedia();
      if (!active) return;
    })();
    return () => { active = false; };
  }, [fetchMedia]);

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const result = await uploadListingMedia(listingId, selectedFiles);
      if (result.failed > 0) {
        setError(`${result.failed} file(s) failed to upload.`);
      }
      setSelectedFiles([]);
      await fetchMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (mediaId: string) => {
    setActionLoadingId(mediaId);
    setError(null);
    try {
      const response = await fetch(`/api/media/${mediaId}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to delete media");
      }
      await fetchMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete media");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSetPrimary = async (mediaId: string) => {
    setActionLoadingId(mediaId);
    setError(null);
    try {
      const response = await fetch(`/api/media/${mediaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPrimary: true }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to set primary media");
      }
      await fetchMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set primary");
    } finally {
      setActionLoadingId(null);
    }
  };

  const sortedMedia = [...media].sort((a, b) => {
    if (a.isPrimary && !b.isPrimary) return -1;
    if (!a.isPrimary && b.isPrimary) return 1;
    return a.displayOrder - b.displayOrder;
  });

  return (
    <div className={styles.manager}>
      <h3 className={styles.title}>Media</h3>

      {error && <p className={styles.error}>{error}</p>}

      {loaded && sortedMedia.length > 0 && (
        <div className={styles.grid}>
          {sortedMedia.map((item) => (
            <div key={item.id} className={styles.mediaItem}>
              <div className={styles.preview}>
                {item.mediaType === "image" && (
                  <img
                    src={item.thumbnailUrl ?? item.publicUrl}
                    alt={item.originalFilename}
                    className={styles.previewImg}
                  />
                )}
                {item.mediaType === "video" && (
                  <div className={styles.previewVideo}>
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.originalFilename}
                        className={styles.previewImg}
                      />
                    ) : (
                      <Film className={styles.previewPlaceholder} />
                    )}
                    <Film className={styles.videoBadge} />
                  </div>
                )}
                {item.mediaType === "document" && (
                  <div className={styles.previewDoc}>
                    <FileText className={styles.previewPlaceholder} />
                  </div>
                )}
                {item.isPrimary && (
                  <span className={styles.primaryBadge}>
                    <Star size={10} /> Primary
                  </span>
                )}
              </div>
              <p className={styles.filename}>{item.originalFilename}</p>
              <div className={styles.itemActions}>
                {!item.isPrimary && (
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => handleSetPrimary(item.id)}
                    disabled={actionLoadingId === item.id}
                    title="Set as primary"
                  >
                    <Star size={13} />
                  </button>
                )}
                <button
                  type="button"
                  className={styles.deleteBtn}
                  onClick={() => handleDelete(item.id)}
                  disabled={actionLoadingId === item.id}
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {loaded && sortedMedia.length === 0 && (
        <div className={styles.empty}>
          <ImageIcon className={styles.emptyIcon} />
          <span>No media yet. Add images or videos below.</span>
        </div>
      )}

      {!loaded && <div className={styles.loading}>Loading media…</div>}

      <div className={styles.uploadSection}>
        <ListingFilePicker
          files={selectedFiles}
          onChange={setSelectedFiles}
          disabled={uploading}
        />
        {selectedFiles.length > 0 && (
          <button
            type="button"
            className={styles.uploadBtn}
            onClick={handleUpload}
            disabled={uploading}
          >
            <Upload size={14} />
            {uploading ? "Uploading…" : `Upload ${selectedFiles.length} file(s)`}
          </button>
        )}
      </div>
    </div>
  );
}