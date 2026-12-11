import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Search, Sprout, ShoppingCart, ShieldCheck, TrendingUp } from "lucide-react";
import { getCategoryTree } from "@/services/category.service";
import { getRecentListings } from "@/services/search.service";
import { ListingCard } from "@/components/listing-card";
import type { CategoryTreeNode } from "@/types/category.types";
import type { ListingSummary } from "@/types/search.types";
import styles from "./page.module.css";

export default async function HomePage() {
  const [categoryResult, listingsResult] = await Promise.allSettled([
    getCategoryTree(),
    getRecentListings(8),
  ]);
  const hasMarketDataError =
    categoryResult.status === "rejected" || listingsResult.status === "rejected";
  const categoryTree =
    categoryResult.status === "fulfilled"
      ? (categoryResult.value as CategoryTreeNode[])
      : [];
  const recentListings =
    listingsResult.status === "fulfilled" ? listingsResult.value : [];

  const mainCategories = categoryTree.filter((c) => c.parent_id === null);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <span className={styles.eyebrow}><Sprout aria-hidden="true" /> Kenya&apos;s agricultural marketplace</span>
          <h1 className={styles.heroTitle}>Where Agriculture Meets <em>Opportunity.</em></h1>
          <p className={styles.heroSubtitle}>
            Discover agricultural products, connect with trusted sellers and find buyers across Kenya.
          </p>
          <form action="/marketplace" method="get" className={styles.searchBar} role="search">
            <Search className={styles.searchIcon} aria-hidden="true" />
            <label className="sr-only" htmlFor="marketplace-search">Search agricultural products</label>
            <input
              id="marketplace-search"
              type="search"
              name="q"
              placeholder="Search maize, dairy, equipment…"
              className={styles.searchInput}
            />
            <button type="submit" className={styles.searchButton}>Search</button>
          </form>
          <div className={styles.heroLinks}>
            <Link href="/marketplace" className={styles.primaryLink}>Explore the marketplace <ArrowRight aria-hidden="true" /></Link>
            <Link href="/dashboard/sell" className={styles.secondaryLink}>Sell your products</Link>
          </div>
        </div>
        <div className={styles.heroVisual}>
          <Image src="/images/kenyan-market-hero.png" alt="A Kenyan farmer in a green vegetable field with a fresh harvest" fill priority sizes="(max-width: 800px) 100vw, 50vw" className={styles.heroImage} />
          <span className={styles.imageCaption}>From the farm, to the market, to your table.</span>
        </div>
      </section>

      {hasMarketDataError && (
        <p className={styles.emptyText} role="status">
          Live marketplace data is temporarily unavailable in this environment. Please check back shortly.
        </p>
      )}

      <section className={styles.trustStrip} aria-label="AgriLink marketplace benefits">
        <div className={styles.trustItem}>
          <span className={styles.trustTitle}>Made for Kenyan agriculture</span>
          <span className={styles.trustText}>A marketplace for the people who grow, trade and buy.</span>
        </div>
        <div className={styles.trustItem}>
          <span className={styles.trustTitle}>Browse by county</span>
          <span className={styles.trustText}>Find products and sellers from across the country.</span>
        </div>
        <div className={styles.trustItem}>
          <span className={styles.trustTitle}>Real marketplace listings</span>
          <span className={styles.trustText}>Explore current products from the AgriLink marketplace.</span>
        </div>
      </section>

      <section id="categories" className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionIntro}>
            <span className={styles.sectionKicker}>Find your corner of the market</span>
            <h2 className={styles.sectionTitle}>What are you looking for?</h2>
          </div>
          <Link href="/marketplace" className={styles.seeAll}>
            Browse all categories <ArrowRight aria-hidden="true" />
          </Link>
        </div>
        {mainCategories.length > 0 ? (
          <div className={styles.categoryGrid} role="region" aria-label="Browse agricultural categories" tabIndex={0}>
            {mainCategories.map((cat, index) => {
            const categoryImage =
              cat.image_url ??
              recentListings.find((listing) => listing.category_id === cat.id)?.primary_image_url ??
              null;

            return (
              <Link
                key={cat.id}
                href={`/marketplace?category=${cat.id}`}
                className={`${styles.categoryCard} ${index === 0 ? styles.categoryCardFeatured : ""}`}
              >
                <span className={styles.categoryVisual}>
                  {categoryImage ? (
                    <Image
                      src={categoryImage}
                      alt=""
                      fill
                      sizes="(max-width: 767px) 78vw, (max-width: 1024px) 50vw, 25vw"
                      className={styles.categoryPhoto}
                    />
                  ) : (
                    <span className={styles.categoryVisualEmpty} aria-hidden="true" />
                  )}
                </span>
                <span className={styles.categoryMeta}>
                  <span className={styles.categoryName}>{cat.name}</span>
                  <span className={styles.categoryCount}>
                    {cat.subcategories.length} subcategories
                  </span>
                  <ArrowRight className={styles.categoryArrow} aria-hidden="true" />
                </span>
              </Link>
            );
            })}
          </div>
        ) : (
          <p className={styles.emptyText}>
            {hasMarketDataError
              ? "Categories could not be loaded right now."
              : "No categories are available yet."}
          </p>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionIntro}>
            <span className={styles.sectionKicker}>Fresh from the field</span>
            <h2 className={styles.sectionTitle}>Recently listed</h2>
          </div>
          <Link href="/marketplace" className={styles.seeAll}>Browse all <ArrowRight aria-hidden="true" /></Link>
        </div>
        {recentListings.length > 0 ? (
          <div className={styles.listingGrid}>
            {recentListings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <p className={styles.emptyText}>
            {hasMarketDataError
              ? "Current listings could not be loaded right now."
              : "No listings yet. Be the first to list!"}
          </p>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionIntro}>
          <span className={styles.sectionKicker}>Trade with confidence</span>
          <h2 className={styles.sectionTitle}>A simpler way to do business</h2>
        </div>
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
        <TrendingUp className={styles.promoIcon} aria-hidden="true" />
        <span className={styles.sectionKicker}>For Kenyan growers and traders</span>
        <h2 className={styles.promoTitle}>Ready to grow your business?</h2>
        <p className={styles.promoText}>
          Subscribe to a business package for more listings, featured placement and verification.
        </p>
        <Link href="/pricing" className={styles.promoButton}>
          View packages
        </Link>
      </section>
    </div>
  );
}
