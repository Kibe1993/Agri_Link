import Link from "next/link";
import { Heart, MapPin } from "lucide-react";

import styles from "./profile-saved.module.css";
import type { UnifiedSavedItems } from "@/services/saved-items.service";

export function ProfileSaved({ saved }: { saved: UnifiedSavedItems }) {
  const hasItems = saved.listings.length > 0 || saved.sellers.length > 0;
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Saved</h1>
      {!hasItems ? (
        <p className={styles.empty}>No saved items yet.</p>
      ) : (
        <>
          {saved.listings.length > 0 && (
            <section>
              <h2 className={styles.sectionTitle}>Saved listings</h2>
              <ul className={styles.listingsGrid}>
                {saved.listings.map((s) => {
                  const listing = s.listing;
                  if (!listing) {
                    return (
                      <li key={s.id} className={styles.listingCardRemoved}>
                        <span className={styles.removedLabel}>Listing no longer available</span>
                      </li>
                    );
                  }
                  return (
                    <li key={s.id} className={styles.listingCard}>
                      <Link href={`/listings/${listing.slug}`} className={styles.listingLink}>
                        {listing.profile_image_url ? (
                          <img
                            src={listing.profile_image_url}
                            alt={listing.title}
                            className={styles.listingImage}
                          />
                        ) : (
                          <div className={styles.listingImagePlaceholder}>
                            <Heart className={styles.placeholderIcon} aria-hidden="true" />
                          </div>
                        )}
                        <div className={styles.listingBody}>
                          <h3 className={styles.listingTitle}>{listing.title}</h3>
                          <p className={styles.listingPrice}>
                            {listing.currency} {(listing.price ?? 0).toLocaleString()}
                          </p>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {saved.sellers.length > 0 && (
            <section>
              <h2 className={styles.sectionTitle}>Saved sellers</h2>
              <ul className={styles.list}>
                {saved.sellers.map((s) => (
                  <li key={s.id} className={styles.row}>
                    <Link href={`/sellers/${s.seller_profile_id}`} className={styles.sellerLink}>
                      <MapPin className={styles.sellerIcon} aria-hidden="true" />
                      View seller profile
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}