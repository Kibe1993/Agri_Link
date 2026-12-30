"use client";

import { useState } from "react";
import { Tag } from "lucide-react";
import Image from "next/image";
import type { VerificationStatus } from "@/types/auth.types";
import { CardShell } from "@/components/cards/card-shell";
import { CardActions } from "@/components/cards/card-actions";
import { TruncatedText } from "@/components/cards/truncated-text";
import { ImageLightbox } from "@/components/lightbox/image-lightbox";
import { VerificationIndicator } from "@/components/ui/verification-indicator";
import { formatRelativeTime } from "@/lib/format-time";
import styles from "./service-card.module.css";

export type ServiceCardData = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  pricing_model: string;
  price: number | null;
  category: { id: string; name: string; slug: string } | null;
  provider: { id: string; full_name: string | null; profile_image_url: string | null } | null;
  service_offering_image: Array<{ image_url: string | null; is_primary: boolean; display_order: number }> | null;
  created_at?: string;
  comment_count?: number;
  favorite_count?: number;
  dislike_count?: number;
};

type Props = {
  service: ServiceCardData;
  verification_status?: VerificationStatus;
  initialIsFavorited?: boolean;
};

export function ServiceCard({ service, verification_status, initialIsFavorited }: Props) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const images = service.service_offering_image ?? [];
  const orderedImages = [...images].sort(
    (a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.display_order - b.display_order,
  );
  const primaryImage = orderedImages[0];
  const imageUrls = orderedImages
    .slice(0, 4)
    .map((img) => img.image_url)
    .filter((url): url is string => url !== null);

  const pricingLabel = service.pricing_model.replace(/_/g, " ");
  const detailHref = `/services/${service.id}`;

  const sellerName = service.provider?.full_name ?? "Anonymous provider";
  const sellerInitial = service.provider?.full_name?.charAt(0).toUpperCase() ?? "?";
  const relativeTime = service.created_at ? formatRelativeTime(service.created_at) : "";

  const carouselImages = imageUrls.length > 1
    ? imageUrls.map((src) => ({ src, alt: service.title }))
    : null;
  const singleImage = primaryImage?.image_url
    ? { src: primaryImage.image_url, alt: service.title }
    : null;
  const lightboxImages = imageUrls.length > 0
    ? imageUrls.map((src) => ({ src, alt: service.title }))
    : singleImage
      ? [singleImage]
      : [];

  const header = (
    <div className={styles.headerRow}>
      <div className={styles.posterLeft}>
        {service.provider?.profile_image_url ? (
          <Image
            src={service.provider.profile_image_url}
            alt={sellerName}
            width={28}
            height={28}
            className={styles.avatar}
            loading="lazy"
          />
        ) : (
          <div className={styles.avatarPlaceholder} aria-hidden="true">
            {sellerInitial}
          </div>
        )}
        <div className={styles.posterText}>
          <span className={styles.sellerName}>{sellerName}</span>
          {relativeTime && <span className={styles.timestamp}>{relativeTime}</span>}
        </div>
      </div>
      <div className={styles.headerRight}>
        {service.price != null ? `KES ${service.price.toLocaleString()}` : pricingLabel}
      </div>
    </div>
  );

  const footer = (
    <>
      <span className={styles.location}>
        {service.category && (
          <>
            <Tag className={styles.categoryIcon} aria-hidden="true" />
            {service.category.name}
          </>
        )}
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
        {verification_status && (
          <VerificationIndicator status={verification_status} size="sm" showLabel={false} />
        )}
        <CardActions
          listingId={service.id}
          listingSlug={service.slug}
          initialIsFavorited={initialIsFavorited}
          initialCommentCount={service.comment_count ?? 0}
          initialFavoriteCount={service.favorite_count ?? 0}
          initialDislikeCount={service.dislike_count ?? 0}
        />
      </div>
    </>
  );

  return (
    <>
      <CardShell
        href={detailHref}
        image={singleImage}
        images={carouselImages ?? undefined}
        header={header}
        footer={footer}
        onImageClick={lightboxImages.length > 0 ? (i) => setLightboxIndex(i) : undefined}
      >
        <h3 className={styles.title}>{service.title}</h3>
        {service.description && (
          <TruncatedText text={service.description} href={detailHref} />
        )}
      </CardShell>
      <ImageLightbox
        images={lightboxImages}
        initialIndex={lightboxIndex ?? 0}
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
      />
    </>
  );
}