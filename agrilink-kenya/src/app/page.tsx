import Link from "next/link";
import Image from "next/image";
import { Search, ArrowRight, Sprout, ShoppingCart, ShieldCheck, TrendingUp, MapPin } from "lucide-react";
import { getCategoryTree } from "@/services/category.service";
import { getRecentListings } from "@/services/search.service";
import { ListingCard } from "@/components/listing-card";
import type { CategoryTreeNode } from "@/types/category.types";
import type { ListingSummary } from "@/types/search.types";
import styles from "./page.module.css";

const HERO_IMAGE = "https://images.unsplash.com/photo-1500382019468-68422ea6cc4f?w=900&q=80&auto=format&fit=crop";

const CATEGORY_IMAGES: Record<string, string> = {
  "Livestock": "https://images.unsplash.com/photo-16050007577-83cc7d5f2b32?w=400&q=80&auto=format&fit=crop",
  "Crops & Produce": "https://images.unsplash.com/photo-1601593768-d0a76e1e0b51?w=400&q=80&auto=format&fit=crop",
  "Poultry & Eggs": "https://images.unsplash.com/photo-1548553994-5f8e8e8e8e8e?w=400&q=80&auto=format&fit=crop",
  "Farm Equipment": "https://images.unsplash.com/photo-1595378984-5f8e8e8e8e8e?w=400&q=80&auto=format&fit=crop",
  "Agricultural Inputs": "https://images.unsplash.com/photo-1595378984-5f8e8e8e8e8e?w=400&q=80&auto=format&fit=crop",
  "Services": "https://images.unsplash.com/photo-1605378984-5f8e8e8e8e8e?w=400&q=80&auto=format&fit=crop",
};

export default async function HomePage() {
  const [categoryTree, recentListings] = await Promise.all([
    getCategoryTree(),
    getRecentListings(8),
  ]);

  const mainCategories = (categoryTree as CategoryTreeNode[]).filter((c) => c.parent_id === null);
  const featuredListings = recentListings.filter((l: ListingSummary) => l.is_featured).slice(0, 4);
  const otherListings = recentListings.filter((l: ListingSummary) => !l.is_featured).slice(0, 4);

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>Agricultural marketplace for Kenya</span>
          <h1 className={styles.heroTitle}>
            Where Agriculture<br />
            Meets Opportunity.
          </h1>
          <p className={styles.heroSubtitle}>
            Discover agricultural products, connect with trusted sellers and find buyers across all 47 counties of Kenya.
          </p>
          <form action="/marketplace" method="get" className={styles.searchBar}>
            <Search className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              name="q"
              placeholder="Search maize, cattle, tractors, seeds..."
              className={styles.searchInput}
              aria-label="Search marketplace"
            />
            <button type="submit" className={styles.searchButton}>Search</button>
          </form>
          <div className={styles.heroActions}>
            <Link href="/marketplace" className={styles.browseButton}>
              Browse marketplace
              <ArrowRight className={styles.browseIcon} aria-hidden="true" />
            </Link>
            <Link href="/dashboard/seller/listings/new" className={styles.sellLink}>
              Sell your products
            </Link>
          </div>
        </div>
        <div className={styles.heroImage}>
          <Image
            src={HERO_IMAGE}
            alt="Kenyan farmer tending to crops in a green field"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className={styles.heroImg}
          />
        </div>
      </section>

      <section className={styles.trustSection}>
        <div className={styles.trustInner}>
          <div className={styles.trustItem}>
            <ShieldCheck className={styles.trustIcon} aria-hidden="true" />
            <span className={styles.trustText}>Verified sellers across Kenya</span>
          </div>
          <div className={styles.trustDivider} />
          <div className={styles.trustItem}>
            <MapPin className={styles.trustIcon} aria-hidden="true" />
            <span className={styles.trustText}>All 47 counties covered</span>
          </div>
          <div className={styles.trustDivider} />
          <div className={styles.trustItem}>
            <Sprout className={styles.trustIcon} aria-hidden="true" />
            <span className={styles.trustText}>Farm to market, directly</span>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Browse by category</h2>
          <Link href="/marketplace" className={styles.seeAll}>
            View all categories
          </Link>
        </div>
        <div className={styles.categoryGrid}>
          {mainCategories.slice(0, 6).map((cat, idx) => {
            const img = CATEGORY_IMAGES[cat.name] ?? "https://images.unsplash.com/photo-1500382019468-68422ea6cc4f?w=400&q=80&auto=format&fit=crop";
            const isLarge = idx === 0 || idx === 3;
            return (
              <Link
                key={cat.id}
                href={`/marketplace?category=${cat.id}`}
                className={`${styles.categoryTile} ${isLarge ? styles.categoryTileLarge : ""}`}
              >
                <Image
                  src={img}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className={styles.categoryImage}
                  loading="lazy"
                />
                <div className={styles.categoryOverlay} />
                <div className={styles.categoryInfo}>
                  <span className={styles.categoryName}>{cat.name}</span>
                  <span className={styles.categoryCount}>
                    {cat.subcategories.length} subcategories
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {featuredListings.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Featured listings</h2>
            <Link href="/marketplace" className={styles.seeAll}>
              See all
            </Link>
          </div>
          <div className={styles.listingGrid}>
            {featuredListings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}

      {otherListings.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Recently added</h2>
            <Link href="/marketplace" className={styles.seeAll}>
              See all
            </Link>
          </div>
          <div className={styles.listingGrid}>
            {otherListings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}

      {recentListings.length === 0 && (
        <section className={styles.section}>
          <div className={styles.emptyState}>
            <h2 className={styles.emptyTitle}>No listings yet</h2>
            <p className={styles.emptyText}>Be the first to list your agricultural products on Agrilink.</p>
            <Link href="/dashboard/seller/listings/new" className={styles.emptyCta}>
              List your first product
            </Link>
          </div>
        </section>
      )}

      <section className={styles.howItWorksSection}>
        <div className={styles.howItWorksInner}>
          <h2 className={styles.howItWorksTitle}>How Agrilink works</h2>
          <div className={styles.steps}>
            <div className={styles.step}>
              <div className={styles.stepNumber}>01</div>
              <h3 className={styles.stepTitle}>List your product</h3>
              <p className={styles.stepText}>
                Create a listing in minutes with photos, pricing and location details.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>02</div>
              <h3 className={styles.stepTitle}>Buyers find you</h3>
              <p className={styles.stepText}>
                Buyers across Kenya browse and search for exactly what they need.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>03</div>
              <h3 className={styles.stepTitle}>Connect directly</h3>
              <p className={styles.stepText}>
                Reveal contact details, call or WhatsApp to negotiate and close the deal.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.ctaSection}>
        <div className={styles.ctaInner}>
          <h2 className={styles.ctaTitle}>
            Ready to grow your<br />agricultural business?
          </h2>
          <p className={styles.ctaText}>
            Join Agrilink today. List your products, reach buyers across Kenya and grow your market.
          </p>
          <div className={styles.ctaActions}>
            <Link href="/dashboard/seller/listings/new" className={styles.ctaPrimary}>
              Start selling
              <ArrowRight className={styles.ctaIcon} aria-hidden="true" />
            </Link>
            <Link href="/marketplace" className={styles.ctaSecondary}>
              Browse marketplace
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
