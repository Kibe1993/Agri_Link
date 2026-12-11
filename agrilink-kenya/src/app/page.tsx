import Link from "next/link";
import { Search, Sprout, ShoppingCart, ShieldCheck, TrendingUp } from "lucide-react";
import { getCategoryTree } from "@/services/category.service";
import { getRecentListings } from "@/services/search.service";
import { ListingCard } from "@/components/listing-card";
import type { CategoryTreeNode } from "@/types/category.types";
import type { ListingSummary } from "@/types/search.types";
import styles from "./page.module.css";

export default async function HomePage() {
  const [categoryTree, recentListings] = await Promise.all([
    getCategoryTree(),
    getRecentListings(8),
  ]);

  const mainCategories = (categoryTree as CategoryTreeNode[]).filter((c) => c.parent_id === null);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <h1 className={styles.heroTitle}>
          Connecting Kenya&apos;s farmers to buyers
        </h1>
        <p className={styles.heroSubtitle}>
          Buy and sell agricultural products, livestock, equipment and services across all 47 counties.
        </p>
        <form action="/marketplace" method="get" className={styles.searchBar}>
          <Search className={styles.searchIcon} />
          <input
            type="text"
            name="q"
            placeholder="Search for maize, cattle, tractors..."
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchButton}>Search</button>
        </form>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Browse by category</h2>
        <div className={styles.categoryGrid}>
          {mainCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/marketplace?category=${cat.id}`}
              className={styles.categoryCard}
            >
              <Sprout className={styles.categoryIcon} />
              <span className={styles.categoryName}>{cat.name}</span>
              <span className={styles.categoryCount}>
                {cat.subcategories.length} subcategories
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Recently listed</h2>
          <Link href="/marketplace" className={styles.seeAll}>See all</Link>
        </div>
        {recentListings.length > 0 ? (
          <div className={styles.listingGrid}>
            {recentListings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <p className={styles.emptyText}>No listings yet. Be the first to list!</p>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>How it works</h2>
        <div className={styles.howItWorks}>
          <div className={styles.step}>
            <div className={styles.stepIcon}><Sprout /></div>
            <h3 className={styles.stepTitle}>List your product</h3>
            <p className={styles.stepText}>Create a listing in minutes with photos and details.</p>
          </div>
          <div className={styles.step}>
            <div className={styles.stepIcon}><ShoppingCart /></div>
            <h3 className={styles.stepTitle}>Buyers find you</h3>
            <p className={styles.stepText}>Buyers across Kenya browse and search for what they need.</p>
          </div>
          <div className={styles.step}>
            <div className={styles.stepIcon}><ShieldCheck /></div>
            <h3 className={styles.stepTitle}>Trade safely</h3>
            <p className={styles.stepText}>Follow our safety guidelines for secure transactions.</p>
          </div>
        </div>
      </section>

      <section className={styles.businessPromo}>
        <TrendingUp className={styles.promoIcon} />
        <h2 className={styles.promoTitle}>Growing your agricultural business?</h2>
        <p className={styles.promoText}>
          Subscribe to a business package for more listings, featured placement and verification.
        </p>
        <Link href="/dashboard/packages" className={styles.promoButton}>
          View packages
        </Link>
      </section>
    </div>
  );
}
