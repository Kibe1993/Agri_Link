"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useRef, useCallback, type ReactNode, type CSSProperties } from "react";
import styles from "./card-shell.module.css";

type CardShellProps = {
  href: string;
  image?: { src: string; alt: string } | null;
  images?: { src: string; alt: string }[];
  fallbackImageSrc?: string;
  badge?: ReactNode;
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  aspectRatio?: string;
  onImageClick?: (index: number) => void;
};

export function CardShell({
  href,
  image,
  images,
  fallbackImageSrc,
  badge,
  header,
  footer,
  children,
  aspectRatio,
  onImageClick,
}: CardShellProps) {
  const imageStyle = aspectRatio
    ? ({ "--card-aspect-ratio": aspectRatio } as CSSProperties)
    : undefined;

  const carouselImages = images && images.length > 1 ? images : null;
  const singleImage = carouselImages ? null : image;

  const handleImageClick = useCallback((e: React.MouseEvent) => {
    if (!onImageClick) return;
    e.preventDefault();
    e.stopPropagation();
    onImageClick(0);
  }, [onImageClick]);

  return (
    <div className={styles.wrapper}>
      <Link href={href} className={styles.cardLink}>
        {header && <div className={styles.header}>{header}</div>}
        <div className={styles.content}>{children}</div>
      </Link>
      {onImageClick ? (
        <button
          type="button"
          className={styles.imageLink}
          onClick={handleImageClick}
          aria-label="Open image viewer"
        >
          <div className={styles.imageWrapper} style={imageStyle}>
            {carouselImages ? (
              <CardCarousel images={carouselImages} />
            ) : singleImage ? (
              <Image
                src={singleImage.src}
                alt={singleImage.alt}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={styles.image}
                loading="lazy"
              />
            ) : fallbackImageSrc ? (
              <Image
                src={fallbackImageSrc}
                alt=""
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={styles.image}
                loading="lazy"
              />
            ) : (
              <div className={styles.placeholder} />
            )}
            {badge && <div className={styles.badgeOverlay}>{badge}</div>}
          </div>
        </button>
      ) : (
        <Link href={href} className={styles.imageLink}>
          <div className={styles.imageWrapper} style={imageStyle}>
            {carouselImages ? (
              <CardCarousel images={carouselImages} />
            ) : singleImage ? (
              <Image
                src={singleImage.src}
                alt={singleImage.alt}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={styles.image}
                loading="lazy"
              />
            ) : fallbackImageSrc ? (
              <Image
                src={fallbackImageSrc}
                alt=""
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={styles.image}
                loading="lazy"
              />
            ) : (
              <div className={styles.placeholder} />
            )}
            {badge && <div className={styles.badgeOverlay}>{badge}</div>}
          </div>
        </Link>
      )}
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}

function CardCarousel({ images }: { images: { src: string; alt: string }[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    setActiveIndex(Math.min(idx, images.length - 1));
  }, [images.length]);

  return (
    <>
      <div
        className={styles.carousel}
        ref={scrollRef}
        onScroll={handleScroll}
      >
        {images.map((img, i) => (
          <div className={styles.carouselSlide} key={i}>
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={styles.image}
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className={styles.dots}>
          {images.map((_, i) => (
            <span
              key={i}
              className={`${styles.dot} ${i === activeIndex ? styles.dotActive : ""}`}
            />
          ))}
        </div>
      )}
    </>
  );
}