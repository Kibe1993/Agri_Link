import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getCategoryBySlug, getCategoryTree, getSubcategories } from "@/services/category.service";
import { getCounties } from "@/services/profile.service";
import { searchListings } from "@/services/search.service";
import { ListingCard } from "@/components/listing-card";
import { FilterSidebar } from "@/components/filter-sidebar";
import type { ListingSummary } from "@/types/search.types";
import type { Category, CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import styles from "./page.module.css";

type SearchParams = {
  q?: string;
  county?: string;
  minPrice?: string;
  maxPrice?: string;
  condition?: string;
  sort?: string;
  page?: string;
};

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ category: slug }, filters] = await Promise.all([params, searchParams]);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const page = Math.max(1, Number.parseInt(filters.page ?? "1", 10) || 1);
  const sort = (filters.sort as "recent" | "price_low" | "price_high" | "relevant") ?? "recent";

  const [searchResult, subcategories, categoryTree, counties] = await Promise.all([
    searchListings({
      q: filters.q,
      category: category.id,
      county: filters.county,
      minPrice: filters.minPrice ? Number(filters.minPrice) : undefined,
      maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
      condition: filters.condition,
      sort,
      page,
      pageSize: 24,
    }),
    getSubcategories(category.id),
    getCategoryTree(),
    getCounties(),
  ]);

  const categoryImage = category.image_url ?? searchResult.results[0]?.primary_image_url ?? null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/marketplace" className={styles.crumbLink}>Marketplace</Link>
          <span className={styles.crumbSep} aria-hidden="true">/</span>
          <span className={styles.crumbCurrent}>{category.name}</span>
        </nav>
        <div className={styles.categoryHero}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>Explore the marketplace</span>
            <h1 className={styles.title}>{category.name}</h1>
            <p className={styles.description}>
              {category.description ?? `Browse current ${category.name.toLowerCase()} listings from sellers across Kenya.`}
            </p>
            <span className={styles.listingCount}>{searchResult.pagination.total} listings</span>
          </div>
          {categoryImage && (
            <div className={styles.heroImageWrap}>
              <Image src={categoryImage} alt="" fill sizes="(max-width: 768px) 100vw, 45vw" className={styles.heroImage} />
            </div>
          )}
        </div>
      </header>

      {subcategories.length > 0 && (
        <section className={styles.section} aria-labelledby="subcategory-heading">
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionEyebrow}>Browse by type</span>
              <h2 id="subcategory-heading" className={styles.sectionTitle}>Explore subcategories</h2>
            </div>
          </div>
          <div className={styles.subcategoryGrid}>
            {subcategories.map((sub: Category) => (
              <Link key={sub.id} href={`/marketplace/${sub.slug}`} className={styles.subcategoryCard}>
                <span className={styles.subcategoryName}>{sub.name}</span>
                <ArrowRight className={styles.subcategoryArrow} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className={styles.listingLayout}>
        <FilterSidebar
          action={`/marketplace/${category.slug}`}
          clearHref={`/marketplace/${category.slug}`}
          fixedCategory={category.id}
          showCategory={false}
          categoryTree={categoryTree as CategoryTreeNode[]}
          counties={counties as County[]}
          currentFilters={{
            q: filters.q,
            category: category.id,
            county: filters.county,
            minPrice: filters.minPrice,
            maxPrice: filters.maxPrice,
            condition: filters.condition,
            sort: filters.sort,
          }}
        />
        <section className={styles.listingSection} aria-labelledby="listing-heading">
          <div className={styles.sectionHeading}>
            <div>
              <span className={styles.sectionEyebrow}>Available now</span>
              <h2 id="listing-heading" className={styles.sectionTitle}>Listings</h2>
            </div>
            <span className={styles.resultCount}>{searchResult.pagination.total} results</span>
          </div>
          {searchResult.results.length === 0 ? (
            <div className={styles.emptyState}>
              <h3 className={styles.emptyTitle}>No listings in this category yet</h3>
              <p className={styles.emptyText}>Try another county or price range, or create a listing of your own.</p>
              <Link href="/dashboard/sell" className={styles.cta}>Create a listing</Link>
            </div>
          ) : (
            <>
              <div className={styles.grid}>
                {searchResult.results.map((listing: ListingSummary) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
              {searchResult.pagination.totalPages > 1 && (
                <nav className={styles.pagination} aria-label="Category listings pagination">
                  {Array.from({ length: searchResult.pagination.totalPages }, (_, index) => index + 1)
                    .filter((number) => Math.abs(number - page) <= 2 || number === 1 || number === searchResult.pagination.totalPages)
                    .map((number) => (
                      <Link
                        key={number}
                        href={`/marketplace/${category.slug}?${buildPageUrl(filters, number)}`}
                        className={`${styles.pageLink} ${number === page ? styles.pageActive : ""}`}
                        aria-current={number === page ? "page" : undefined}
                      >
                        {number}
                      </Link>
                    ))}
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function buildPageUrl(filters: SearchParams, page: number): string {
  const query = new URLSearchParams();
  if (filters.q) query.set("q", filters.q);
  if (filters.county) query.set("county", filters.county);
  if (filters.minPrice) query.set("minPrice", filters.minPrice);
  if (filters.maxPrice) query.set("maxPrice", filters.maxPrice);
  if (filters.condition) query.set("condition", filters.condition);
  if (filters.sort) query.set("sort", filters.sort);
  query.set("page", String(page));
  return query.toString();
}
