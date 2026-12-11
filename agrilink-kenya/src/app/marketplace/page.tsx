import { searchListings } from "@/services/search.service";
import { getCategoryTree } from "@/services/category.service";
import { getCounties } from "@/services/profile.service";
import { ListingCard } from "@/components/listing-card";
import { FilterSidebar } from "@/components/filter-sidebar";
import type { ListingSummary } from "@/types/search.types";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import styles from "./page.module.css";

type SearchParams = {
  q?: string;
  category?: string;
  county?: string;
  minPrice?: string;
  maxPrice?: string;
  condition?: string;
  sort?: string;
  page?: string;
};

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const page = parseInt(params.page ?? "1", 10) || 1;

  const [searchResult, categoryTree, counties] = await Promise.all([
    searchListings({
      q: params.q,
      category: params.category,
      county: params.county,
      minPrice: params.minPrice ? parseFloat(params.minPrice) : undefined,
      maxPrice: params.maxPrice ? parseFloat(params.maxPrice) : undefined,
      condition: params.condition,
      sort: (params.sort as "recent" | "price_low" | "price_high" | "relevant") ?? "recent",
      page,
      pageSize: 20,
    }),
    getCategoryTree(),
    getCounties(),
  ]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Kenya / Fresh from the field</p>
        <h1 className={styles.title}>Marketplace</h1>
        <p className={styles.subtitle}>
          Browse agricultural products and services across Kenya.
        </p>
      </header>

      <div className={styles.layout}>
        <FilterSidebar
          categoryTree={categoryTree as CategoryTreeNode[]}
          counties={counties as County[]}
          currentFilters={{
            q: params.q,
            category: params.category,
            county: params.county,
            minPrice: params.minPrice,
            maxPrice: params.maxPrice,
            condition: params.condition,
            sort: params.sort,
          }}
        />

        <section className={styles.main} aria-label="Marketplace results">
          <div className={styles.resultsMeta}>
            <p className={styles.resultCount}>{searchResult.pagination.total} listings found</p>
            <form action="/marketplace" method="get" className={styles.sortForm}>
              {params.q && <input type="hidden" name="q" value={params.q} />}
              {params.category && <input type="hidden" name="category" value={params.category} />}
              {params.county && <input type="hidden" name="county" value={params.county} />}
              {params.minPrice && <input type="hidden" name="minPrice" value={params.minPrice} />}
              {params.maxPrice && <input type="hidden" name="maxPrice" value={params.maxPrice} />}
              {params.condition && <input type="hidden" name="condition" value={params.condition} />}
              <input type="hidden" name="page" value="1" />
              <label className={styles.sortLabel} htmlFor="marketplace-sort">Sort by</label>
              <select id="marketplace-sort" name="sort" defaultValue={params.sort ?? "recent"} className={styles.sortSelect}>
                <option value="recent">Recently added</option>
                <option value="price_low">Price: low to high</option>
                <option value="price_high">Price: high to low</option>
                <option value="relevant">Most relevant</option>
              </select>
              <button type="submit" className={styles.sortButton}>Apply</button>
            </form>
          </div>

          {searchResult.results.length === 0 ? (
            <div className={styles.emptyState}>
              <h2 className={styles.emptyTitle}>No listings found</h2>
              <p className={styles.emptyText}>
                Try broadening your filters or searching with different keywords.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.grid}>
                {searchResult.results.map((listing: ListingSummary) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>
              {searchResult.pagination.totalPages > 1 && (
                <nav className={styles.pagination} aria-label="Marketplace pagination">
                  {Array.from({ length: searchResult.pagination.totalPages }, (_, i) => i + 1)
                    .filter((p) => Math.abs(p - page) <= 2 || p === 1 || p === searchResult.pagination.totalPages)
                    .map((p, i, arr) => (
                      <span key={p} className={styles.paginationItems}>
                        {i > 0 && arr[i - 1] !== p - 1 && <span className={styles.ellipsis}>…</span>}
                        <a
                          href={`/marketplace?${buildPageUrl(params, p)}`}
                          className={`${styles.pageLink} ${p === page ? styles.pageActive : ""}`}
                          aria-current={p === page ? "page" : undefined}
                        >
                          {p}
                        </a>
                      </span>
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

function buildPageUrl(params: SearchParams, page: number): string {
  const url = new URLSearchParams();
  if (params.q) url.set("q", params.q);
  if (params.category) url.set("category", params.category);
  if (params.county) url.set("county", params.county);
  if (params.minPrice) url.set("minPrice", params.minPrice);
  if (params.maxPrice) url.set("maxPrice", params.maxPrice);
  if (params.condition) url.set("condition", params.condition);
  if (params.sort) url.set("sort", params.sort);
  url.set("page", String(page));
  return url.toString();
}
