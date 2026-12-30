"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { FileText, ImageOff, Play, AlertTriangle, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { EntityType, MediaAsset } from "@/types/media.types";
import styles from "./media-gallery.module.css";

type VideoPlayerProps = {
  src: string;
  mimeType: string;
  poster?: string;
};

function VideoPlayer({ src, mimeType, poster }: VideoPlayerProps) {
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);

  const handlePlay = useCallback(() => {
    setPlaying(true);
  }, []);

  if (failed) {
    return (
      <div className={styles.heroVideoError} role="alert">
        <AlertTriangle aria-hidden="true" />
        <span>This video could not be loaded in the browser.</span>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.videoRetryBtn}
        >
          Open video in new tab
        </a>
        <button
          type="button"
          className={styles.videoRetryBtn}
          onClick={() => { setFailed(false); setPlaying(false); }}
        >
          Back to thumbnail
        </button>
      </div>
    );
  }

  if (!playing) {
    return (
      <div className={styles.heroVideoWrap}>
        {poster ? (
          <Image
            src={poster}
            alt="Video thumbnail"
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className={styles.heroImage}
            style={{ objectFit: "cover" }}
          />
        ) : (
          <div className={styles.videoNoPoster} />
        )}
        <button
          type="button"
          className={styles.videoPlayBtn}
          onClick={handlePlay}
          aria-label="Play video"
        >
          <Play aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <video
      controls
      autoPlay
      playsInline
      poster={poster}
      className={styles.heroVideo}
      onError={() => setFailed(true)}
    >
      <source src={src} />
      <source src={src} type={mimeType} />
    </video>
  );
}

type MediaGalleryProps = {
  entityType: EntityType;
  entityId: string;
};

export function MediaGallery({ entityType, entityId }: MediaGalleryProps) {
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const closeLightbox = useCallback(() => setLightboxOpen(false), []);
  const openLightbox = useCallback(() => setLightboxOpen(true), []);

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

  const imagesAndVideos = media.filter((m) => m.mediaType === "image" || m.mediaType === "video");
  const documents = media.filter((m) => m.mediaType === "document");

  const goToPrev = useCallback(() => {
    setActiveIndex((i) => (i - 1 + imagesAndVideos.length) % imagesAndVideos.length);
  }, [imagesAndVideos.length]);

  const goToNext = useCallback(() => {
    setActiveIndex((i) => (i + 1) % imagesAndVideos.length);
  }, [imagesAndVideos.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") goToPrev();
      if (e.key === "ArrowRight") goToNext();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxOpen, closeLightbox, goToPrev, goToNext]);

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

  const active = imagesAndVideos[activeIndex] ?? imagesAndVideos[0];
  const showArrows = imagesAndVideos.length > 1;

  return (
    <div className={styles.gallery}>
      <div className={styles.hero}>
        {active && active.mediaType === "image" && (
          <Image
            src={active.publicUrl}
            alt={active.originalFilename}
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className={styles.heroImage}
            onClick={openLightbox}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(); } }}
            aria-label="Open full-size image"
            style={{ objectFit: "cover" }}
          />
        )}
        {active && active.mediaType === "video" && (
          <VideoPlayer
            key={active.id}
            src={active.publicUrl}
            mimeType={active.mimeType}
            poster={active.thumbnailUrl ?? undefined}
          />
        )}
        {showArrows && (
          <>
            <button
              type="button"
              className={styles.navArrow}
              onClick={goToPrev}
              aria-label="Previous image"
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`${styles.navArrow} ${styles.navArrowRight}`}
              onClick={goToNext}
              aria-label="Next image"
            >
              <ChevronRight aria-hidden="true" />
            </button>
            <span className={styles.counter}>
              {activeIndex + 1} / {imagesAndVideos.length}
            </span>
          </>
        )}
      </div>

      {imagesAndVideos.length > 1 && (
        <div className={styles.thumbStrip}>
          {imagesAndVideos.map((item, idx) => (
            <div
              key={item.id}
              className={`${styles.thumb} ${idx === activeIndex ? styles.thumbActive : ""}`}
              onClick={() => setActiveIndex(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setActiveIndex(idx);
                }
              }}
            >
              {item.mediaType === "image" && (
                <Image
                  src={item.thumbnailUrl ?? item.publicUrl}
                  alt={item.originalFilename}
                  fill
                  sizes="100px"
                  className={styles.thumbImage}
                  style={{ objectFit: "cover" }}
                />
              )}
              {item.mediaType === "video" && (
                <div className={styles.thumbVideo}>
                  {item.thumbnailUrl ? (
                    <Image
                      src={item.thumbnailUrl}
                      alt={item.originalFilename}
                      fill
                      sizes="100px"
                      className={styles.thumbImage}
                      style={{ objectFit: "cover" }}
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

      {lightboxOpen && active && active.mediaType === "image" && (
        <div className={styles.lightbox} onClick={closeLightbox} role="dialog" aria-modal="true" aria-label="Full-size image viewer">
          <button
            type="button"
            className={styles.lightboxClose}
            onClick={closeLightbox}
            aria-label="Close image viewer"
          >
            <X aria-hidden="true" />
          </button>
          <Image
            src={active.publicUrl}
            alt={active.originalFilename}
            fill
            sizes="90vw"
            className={styles.lightboxImage}
            onClick={(e) => e.stopPropagation()}
            style={{ objectFit: "contain" }}
          />
          {showArrows && (
            <>
              <button
                type="button"
                className={styles.lightboxArrow}
                onClick={(e) => { e.stopPropagation(); goToPrev(); }}
                aria-label="Previous image"
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`${styles.lightboxArrow} ${styles.lightboxArrowRight}`}
                onClick={(e) => { e.stopPropagation(); goToNext(); }}
                aria-label="Next image"
              >
                <ChevronRight aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}