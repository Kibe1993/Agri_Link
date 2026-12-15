import Link from "next/link";
import Image from "next/image";
import { getRelatedCategories } from "@/services/category-relationship.service";
import { getRecentInCategory } from "@/services/search.service";
import type { ListingSummary } from "@/types/search.types";
import styles from "./related-products.module.css";

type Props = {
  categoryId: string;
  excludeListingId?: string;
};

type RelatedSection = {
  categoryName: string;
  categorySlug: string;
  label: string;
  listings: ListingSummary[];
};

export async function RelatedProducts({ categoryId, excludeListingId }: Props) {
  const relatedCategories = await getRelatedCategories(categoryId);

  if (relatedCategories.length === 0) return null;

  const sections: RelatedSection[] = [];

  for (const rel of relatedCategories) {
    const listings = await getRecentInCategory(
      rel.target_category_id,
      excludeListingId ?? "",
      4,
    );
    if (listings.length > 0) {
      sections.push({
        categoryName: rel.target_category_name,
        categorySlug: rel.target_category_slug,
        label: rel.display_label,
        listings,
      });
    }
  }

  if (sections.length === 0) return null;

  return (
    <section className={styles.section} aria-label="Related products">
      <h2 className={styles.heading}>Related products you might need</h2>
      {sections.map((section) => (
        <div key={section.categorySlug} className={styles.categoryGroup}>
          <Link
            href={`/marketplace/${section.categorySlug}`}
            className={styles.categoryLink}
          >
            {section.categoryName}
          </Link>
          <p className={styles.label}>{section.label}</p>
          <div className={styles.listings}>
            {section.listings.map((listing) => (
              <Link
                key={listing.id}
                href={`/listings/${listing.slug}`}
                className={styles.listingCard}
              >
                {listing.primary_image_url && (
                  <Image
                    src={listing.primary_image_url}
                    alt={listing.title}
                    width={400}
                    height={120}
                    className={styles.listingImage}
                  />
                )}
                <div className={styles.listingInfo}>
                  <p className={styles.listingTitle}>{listing.title}</p>
                  <p className={styles.listingPrice}>
                    KES {listing.price.toLocaleString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}