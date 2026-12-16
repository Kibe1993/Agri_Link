import Link from "next/link";
import Image from "next/image";
import type { ReactNode, CSSProperties } from "react";
import styles from "./card-shell.module.css";

type CardShellProps = {
  href: string;
  image?: { src: string; alt: string } | null;
  fallbackImageSrc?: string;
  badge?: ReactNode;
  children: ReactNode;
  aspectRatio?: string;
};

export function CardShell({ href, image, fallbackImageSrc, badge, children, aspectRatio }: CardShellProps) {
  const imageStyle = aspectRatio
    ? ({ "--card-aspect-ratio": aspectRatio } as CSSProperties)
    : undefined;

  return (
    <Link href={href} className={styles.card}>
      <div className={styles.imageWrapper} style={imageStyle}>
        {image ? (
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(max-width: 639px) calc(100vw - 2rem), (max-width: 1023px) 42vw, (max-width: 1319px) 28vw, 360px"
            className={styles.image}
            loading="lazy"
          />
        ) : fallbackImageSrc ? (
          <Image
            src={fallbackImageSrc}
            alt=""
            fill
            sizes="(max-width: 639px) calc(100vw - 2rem), (max-width: 1023px) 42vw, (max-width: 1319px) 28vw, 360px"
            className={styles.image}
            loading="lazy"
          />
        ) : (
          <div className={styles.placeholder} />
        )}
        {badge && <div className={styles.badgeOverlay}>{badge}</div>}
      </div>
      <div className={styles.content}>{children}</div>
    </Link>
  );
}
