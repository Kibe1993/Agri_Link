import { Star, MapPin } from "lucide-react";
import type { ListingSummary } from "@/types/search.types";
import type { VerificationStatus } from "@/types/auth.types";
import { CardShell } from "@/components/cards/card-shell";
import { VerificationIndicator } from "@/components/ui/verification-indicator";
import { getCategoryImage } from "@/lib/category-images";
import styles from "./produce-card.module.css";

type ProduceCardProps = {
  listing: ListingSummary & {
    card_type?: "produce";
    verification_status?: VerificationStatus;
    quantity_available?: number | null;
    quantity_unit?: string | null;
  };
};

export function ProduceCard({ listing }: ProduceCardProps) {
  const featuredBadge = listing.is_featured ? (
    <span className={styles.featuredBadge}>
      <Star className={styles.starIcon} aria-hidden="true" />
      Sponsored
    </span>
  ) : undefined;

  const quantityText =
    listing.quantity_available != null && listing.quantity_available > 0
      ? `${listing.quantity_available.toLocaleString()}${listing.quantity_unit ? ` ${listing.quantity_unit}` : ""} available`
      : null;

  return (
    <CardShell
      href={`/listings/${listing.slug}`}
      image={
        listing.primary_image_url
          ? { src: listing.primary_image_url, alt: listing.title }
          : null
      }
      fallbackImageSrc={getCategoryImage(listing.category_slug) ?? undefined}
      badge={featuredBadge}
    >
      <div className={styles.metaRow}>
        <span className={styles.category}>{listing.category_name}</span>
        {listing.county_name && (
          <span className={styles.location}>
            <MapPin className={styles.locationIcon} aria-hidden="true" />
            {listing.county_name}
          </span>
        )}
      </div>
      <h3 className={styles.title}>{listing.title}</h3>
      {quantityText && <p className={styles.quantity}>{quantityText}</p>}
      <div className={styles.priceRow}>
        <p className={styles.price}>
          KES {listing.price.toLocaleString()}
          {listing.price_unit && (
            <span className={styles.priceUnit}> {listing.price_unit}</span>
          )}
        </p>
        {listing.verification_status && (
          <VerificationIndicator
            status={listing.verification_status}
            size="sm"
            showLabel={false}
          />
        )}
      </div>
    </CardShell>
  );
}