import Link from "next/link";
import Image from "next/image";
import { Star, MapPin } from "lucide-react";
import type { ListingSummary } from "@/types/search.types";
import styles from "./listing-card.module.css";

type Props = {
  listing: ListingSummary;
};

export function ListingCard({ listing }: Props) {
  return (
    <Link href={`/listings/${listing.slug}`} className={styles.card}>
      <div className={styles.imageWrapper}>
        {listing.primary_image_url ? (
          <Image
            src={listing.primary_image_url}
            alt={listing.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={styles.image}
            loading="lazy"
          />
        ) : (
          <div className={styles.placeholder} />
        )}
        {listing.is_featured && (
          <span className={styles.featuredBadge}>
            <Star className={styles.starIcon} />
            Sponsored
          </span>
        )}
      </div>
      <div className={styles.content}>
        <h3 className={styles.title}>{listing.title}</h3>
        <p className={styles.price}>
          KES {listing.price.toLocaleString()}
          {listing.price_unit && <span className={styles.priceUnit}> {listing.price_unit}</span>}
        </p>
        <div className={styles.meta}>
          <span className={styles.category}>{listing.category_name}</span>
          {listing.county_name && (
            <span className={styles.location}>
              <MapPin className={styles.locationIcon} />
              {listing.county_name}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}