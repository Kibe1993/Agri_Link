import Link from "next/link";
import Image from "next/image";
import type { ReactNode, CSSProperties } from "react";
import styles from "./card-shell.module.css";

type CardShellProps = {
  href: string;
  image?: { src: string; alt: string } | null;
  fallbackImageSrc?: string;
  badge?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  aspectRatio?: string;
};

export function CardShell({ href, image, fallbackImageSrc, badge, action, children, aspectRatio }: CardShellProps) {
  const imageStyle = aspectRatio
    ? ({ "--card-aspect-ratio": aspectRatio } as CSSProperties)
    : undefined;

  return (
    <div className={styles.wrapper}>
      <Link href={href} className={styles.card}>
        <div className={styles.imageWrapper} style={imageStyle}>
          {image ? (
            <Image
              src={image.src}
              alt={image.alt}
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
        <div className={styles.content}>{children}</div>
      </Link>
      {action && <div className={styles.actionOverlay}>{action}</div>}
    </div>
  );
}