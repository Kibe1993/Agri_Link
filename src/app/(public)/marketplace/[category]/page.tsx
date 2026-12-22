import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoryBySlug, getSubcategories } from "@/services/category.service";
import { searchListings } from "@/services/search.service";
import { getSession } from "@/services/auth.service";
import { getFavoritedListingIds } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";
import type { ListingSummary } from "@/types/search.types";
import styles from "./page.module.css";

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category: slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const [searchResult, subcategories] = await Promise.all([
    searchListings({ category: category.id, pageSize: 24, sort: "recent" }),
    getSubcategories(category.id),
  ]);

  const session = await getSession().catch(() => null);
  const favoritedIds = session ? await getFavoritedListingIds(session).catch(() => new Set<string>()) : new Set<string>();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <nav className={styles.breadcrumb}>
          <Link href="/marketplace" className={styles.crumbLink}>Marketplace</Link>
          <span className={styles.crumbSep}>/</span>
          <span className={styles.crumbCurrent}>{category.name}</span>
        </nav>
        <h1 className={styles.title}>{category.name}</h1>
        {category.description && <p className={styles.description}>{category.description}</p>}
      </header>

      {subcategories.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Subcategories</h2>
          <div className={styles.subcategoryGrid}>
            {subcategories.map((sub) => (
              <Link key={sub.id} href={`/marketplace/${sub.slug}`} className={styles.subcategoryCard}>
                <h3 className={styles.subcategoryName}>{sub.name}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Listings</h2>
        {searchResult.results.length === 0 ? (
          <div className={styles.emptyState}>
            <h3 className={styles.emptyTitle}>No listings in this category yet</h3>
            <p className={styles.emptyText}>Be the first to advertise here.</p>
            <Link href="/create" className={styles.cta}>Create a listing</Link>
          </div>
        ) : (
          <div className={styles.grid}>
            {searchResult.results.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} initialIsFavorited={favoritedIds.has(listing.id)} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}