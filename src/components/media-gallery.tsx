"use client";

import { useState, useEffect } from "react";
import { FileText, ImageOff, Play } from "lucide-react";
import type { EntityType, MediaAsset } from "@/types/media.types";
import styles from "./media-gallery.module.css";

type MediaGalleryProps = {
  entityType: EntityType;
  entityId: string;
};

export function MediaGallery({ entityType, entityId }: MediaGalleryProps) {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch(
          `/api/media?entity_type=${entityType}&entity_id=${entityId}`,
        );
        if (response.ok) {
          const data = (await response.json()) as { media: MediaAsset[] };
          setMedia(data.media);
        }
      } catch {
        // Best-effort fetch
      } finally {
        setLoaded(true);
      }
    })();
  }, [entityType, entityId]);

  if (!loaded) {
    return <div className={styles.loading} aria-label="Loading media" />;
  }

  if (media.length === 0) {
    return (
      <div className={styles.empty}>
        <ImageOff className={styles.emptyIcon} aria-hidden="true" />
        <span>No media available</span>
      </div>
    );
  }

  const primary = media.find((m) => m.isPrimary) ?? media[0];
  const others = media.filter((m) => m.id !== primary!.id);
  const imagesAndVideos = others.filter((m) => m.mediaType === "image" || m.mediaType === "video");
  const documents = media.filter((m) => m.mediaType === "document");

  return (
    <div className={styles.gallery}>
      <div className={styles.hero}>
        {primary!.mediaType === "image" && (
          <img
            src={primary!.publicUrl}
            alt={primary!.originalFilename}
            className={styles.heroImage}
          />
        )}
        {primary!.mediaType === "video" && (
          <video
            controls
            poster={primary!.thumbnailUrl ?? undefined}
            className={styles.heroVideo}
          >
            <source src={primary!.publicUrl} />
          </video>
        )}
        {primary!.mediaType === "document" && (
          <div className={styles.heroDoc}>
            <FileText className={styles.heroDocIcon} aria-hidden="true" />
            <a
              href={primary!.publicUrl}
              download
              className={styles.docLink}
            >
              {primary!.originalFilename}
            </a>
          </div>
        )}
      </div>

      {imagesAndVideos.length > 0 && (
        <div className={styles.thumbStrip}>
          {imagesAndVideos.map((item) => (
            <div key={item.id} className={styles.thumb}>
              {item.mediaType === "image" && (
                <img
                  src={item.thumbnailUrl ?? item.publicUrl}
                  alt={item.originalFilename}
                  loading="lazy"
                  className={styles.thumbImage}
                />
              )}
              {item.mediaType === "video" && (
                <div className={styles.thumbVideo}>
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.originalFilename}
                      loading="lazy"
                      className={styles.thumbImage}
                    />
                  ) : (
                    <div className={styles.thumbImage} aria-hidden="true" />
                  )}
                  <Play className={styles.thumbPlay} aria-hidden="true" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {documents.length > 0 && (
        <div className={styles.docs}>
          <h3 className={styles.docsTitle}>Documents</h3>
          <ul className={styles.docsList}>
            {documents.map((doc) => (
              <li key={doc.id} className={styles.docItem}>
                <FileText className={styles.docIcon} aria-hidden="true" />
                <a href={doc.publicUrl} download className={styles.docLink}>
                  {doc.originalFilename}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}