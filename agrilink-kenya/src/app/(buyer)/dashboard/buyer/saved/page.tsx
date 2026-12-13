import { getSession } from "@/services/auth.service";
import { getSavedListings } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";
import styles from "./page.module.css";

export default async function SavedListingsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <h1 className={styles.title}>Saved listings</h1>
        <p className={styles.subtitle}>Sign in and complete your profile to save listings.</p>
      </div>
    );
  }

  const savedListings = await getSavedListings(session);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Saved listings</h1>
      {savedListings.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No saved listings yet</h2>
          <p className={styles.emptyText}>
            Browse the marketplace and save products you are interested in.
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {savedListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}