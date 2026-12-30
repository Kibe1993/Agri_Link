"use client";

import { useState } from "react";
import { Star, MapPin } from "lucide-react";
import Image from "next/image";
import type { ListingSummary } from "@/types/search.types";
import type { VerificationStatus } from "@/types/auth.types";
import { CardShell } from "@/components/cards/card-shell";
import { CardActions } from "@/components/cards/card-actions";
import { TruncatedText } from "@/components/cards/truncated-text";
import { ImageLightbox } from "@/components/lightbox/image-lightbox";
import { ListingPrice } from "@/components/listing-price";
import { getCategoryImage } from "@/lib/category-images";
import { formatRelativeTime } from "@/lib/format-time";
import styles from "./produce-card.module.css";

type ProduceCardProps = {
  listing: ListingSummary & {
    card_type?: "produce";
    verification_status?: VerificationStatus;
    quantity_available?: number | null;
    quantity_unit?: string | null;
  };
  initialIsFavorited?: boolean;
};

export function ProduceCard({ listing, initialIsFavorited }: ProduceCardProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const featuredBadge = listing.is_featured ? (
    <span className={styles.featuredBadge}>
      <Star className={styles.starIcon} aria-hidden="true" />
      Sponsored
    </span>
  ) : undefined;

  const carouselImages =
    listing.images && listing.images.length > 1
      ? listing.images.map((src) => ({ src, alt: listing.title }))
      : null;

  const singleImage =
    listing.primary_image_url
      ? { src: listing.primary_image_url, alt: listing.title }
      : null;

  const lightboxImages =
    listing.images && listing.images.length > 0
      ? listing.images.map((src) => ({ src, alt: listing.title }))
      : singleImage
        ? [singleImage]
        : [];

  const sellerInitial = listing.seller_name?.charAt(0).toUpperCase() ?? "?";
  const relativeTime = formatRelativeTime(listing.created_at);
  const detailHref = `/listings/${listing.slug}`;

  const header = (
    <div className={styles.headerRow}>
      <div className={styles.posterLeft}>
        {listing.seller_avatar_url ? (
          <Image
            src={listing.seller_avatar_url}
            alt={listing.seller_name ?? "Seller"}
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
          <span className={styles.sellerName}>{listing.seller_name ?? "Unknown seller"}</span>
          <span className={styles.timestamp}>{relativeTime}</span>
        </div>
      </div>
      <div className={styles.headerRight}>
        <ListingPrice
          priceType={(listing as { price_type?: "fixed" | "quote" }).price_type ?? "fixed"}
          price={listing.price}
          priceUnit={listing.price_unit}
        />
      </div>
    </div>
  );

  const footer = (
    <>
      {listing.county_name ? (
        <span className={styles.location}>
          <MapPin className={styles.locationIcon} aria-hidden="true" />
          {listing.county_name}
        </span>
      ) : (
        <span />
      )}
      <CardActions
        listingId={listing.id}
        listingSlug={listing.slug}
        initialIsFavorited={initialIsFavorited}
        initialCommentCount={listing.comment_count}
        initialFavoriteCount={listing.favorite_count}
        initialDislikeCount={listing.dislike_count}
      />
    </>
  );

  return (
    <>
      <CardShell
        href={detailHref}
        image={singleImage}
        images={carouselImages ?? undefined}
        fallbackImageSrc={getCategoryImage(listing.category_slug) ?? undefined}
        badge={featuredBadge}
        header={header}
        footer={footer}
        onImageClick={lightboxImages.length > 0 ? (i) => setLightboxIndex(i) : undefined}
      >
        <h3 className={styles.title}>{listing.title}</h3>
        {listing.description && (
          <TruncatedText text={listing.description} href={detailHref} />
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