import { Heart } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSavedListings } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export default async function SavedListingsPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <PageHeader title="Saved listings" description="Sign in and complete your profile to save listings." />
      </div>
    );
  }

  const savedListings = await getSavedListings(session);

  return (
    <div className={styles.page}>
      <PageHeader title="Saved listings" />
      {savedListings.length === 0 ? (
        <EmptyState icon={Heart} title="No saved listings yet" message="Browse the marketplace and save products you are interested in." />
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