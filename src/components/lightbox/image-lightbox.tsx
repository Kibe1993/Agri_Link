"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./image-lightbox.module.css";

type LightboxImage = { src: string; alt: string };

type ImageLightboxProps = {
  images: LightboxImage[];
  initialIndex?: number;
  open: boolean;
  onClose: () => void;
};

/**
 * Full-screen image viewer rendered via a portal to document.body.
 * Spec §8.7.1: opens without navigation, keyboard nav (ESC/arrows),
 * click-outside / close-button dismiss, focus trap, body scroll lock.
 */
export function ImageLightbox({ images, initialIndex = 0, open, onClose }: ImageLightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [loadError, setLoadError] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    // Reset to the trigger index when the lightbox opens. This is a prop-to-state
    // sync that only runs on open transition — not a cascading render risk.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (open) setCurrentIndex(initialIndex);
  }, [open, initialIndex]);

  const close = useCallback(() => {
    onClose();
  }, [onClose]);

  const goPrev = useCallback(() => {
    setLoadError(false);
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  const goNext = useCallback(() => {
    setLoadError(false);
    setCurrentIndex((i) => Math.min(images.length - 1, i + 1));
  }, [images.length]);

  // Body scroll lock + focus save/restore + keyboard handlers
  useEffect(() => {
    if (!open) return;
    previousActiveElement.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    // Focus close button after render
    const t = window.setTimeout(() => closeButtonRef.current?.focus(), 0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight" && images.length > 1) {
        e.preventDefault();
        goNext();
      } else if (e.key === "Tab") {
        // Simple focus trap — keep focus within overlay
        const overlay = overlayRef.current;
        if (!overlay) return;
        const focusable = overlay.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      previousActiveElement.current?.focus?.();
    };
  }, [open, close, goPrev, goNext, images.length]);

  if (!open || images.length === 0) return null;
  if (typeof document === "undefined") return null;

  const current = images[currentIndex];
  if (!current) return null;
  const hasMultiple = images.length > 1;

  return createPortal(
    <div
      ref={overlayRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`Image ${currentIndex + 1} of ${images.length}: ${current.alt}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <button
        ref={closeButtonRef}
        type="button"
        className={styles.closeBtn}
        onClick={close}
        aria-label="Close image viewer"
      >
        <X size={20} aria-hidden="true" />
      </button>

      {hasMultiple && (
        <button
          type="button"
          className={`${styles.navBtn} ${styles.prevBtn}`}
          onClick={goPrev}
          disabled={currentIndex === 0}
          aria-label="Previous image"
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      )}

      <div className={styles.imageWrap}>
        {loadError ? (
          <p className={styles.error}>Image could not be loaded.</p>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- lightbox needs raw img for object-fit: contain at arbitrary aspect
          <img
            src={current.src}
            alt={current.alt}
            className={styles.image}
            onError={() => setLoadError(true)}
          />
        )}
      </div>

      {hasMultiple && (
        <button
          type="button"
          className={`${styles.navBtn} ${styles.nextBtn}`}
          onClick={goNext}
          disabled={currentIndex === images.length - 1}
          aria-label="Next image"
        >
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      )}

      {hasMultiple && (
        <span className={styles.position}>
          {currentIndex + 1} / {images.length}
        </span>
      )}
    </div>,
    document.body,
  );
}