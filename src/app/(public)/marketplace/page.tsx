import { searchListings } from "@/services/search.service";
import { getCategoryTree } from "@/services/category.service";
import { getCounties } from "@/services/profile.service";
import { getSession } from "@/services/auth.service";
import { getFavoritedListingIds } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";
import { FilterSidebar } from "@/components/filter-sidebar";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { PackageSearch } from "lucide-react";
import type { ListingSummary } from "@/types/search.types";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County } from "@/types/auth.types";
import type { SortOption } from "@/types/search.types";
import styles from "./page.module.css";

type SearchParams = {
  q?: string;
  category?: string;
  subcategory?: string;
  county?: string;
  locality?: string;
  minPrice?: string;
  maxPrice?: string;
  sellerType?: string;
  condition?: string;
  sort?: string;
  page?: string;
  attributes?: string;
  family?: string;
};

const FAMILY_TITLES: Record<string, { title: string; description: string }> = {
  produce: { title: "Produce", description: "Fresh agricultural produce — crops, livestock, poultry, and eggs from Kenyan farmers." },
  products: { title: "Products", description: "Farm equipment, inputs, tools, and machinery for your agricultural operations." },
};

export default async function MarketplacePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const page = parseInt(params.page ?? "1", 10) || 1;
  const family = params.family === "produce" || params.family === "products" ? params.family : undefined;
  const heading = family && FAMILY_TITLES[family]
    ? FAMILY_TITLES[family]
    : { title: "Marketplace", description: "Browse agricultural products and services across Kenya." };

  const [searchResult, categoryTree, counties] = await Promise.allSettled([
    searchListings({
      q: params.q,
      category: params.category,
      subcategory: params.subcategory,
      county: params.county,
      locality: params.locality,
      minPrice: params.minPrice ? parseFloat(params.minPrice) : undefined,
      maxPrice: params.maxPrice ? parseFloat(params.maxPrice) : undefined,
      sellerType: params.sellerType,
      condition: params.condition,
      sort: (params.sort as SortOption) ?? "recent",
      page,
      pageSize: 20,
      listingType: family,
    }),
    getCategoryTree(),
    getCounties(),
  ]);

  const listings = searchResult.status === "fulfilled" ? searchResult.value : { results: [], pagination: { total: 0, page, pageSize: 20, totalPages: 0 } };
  const tree = categoryTree.status === "fulfilled" ? (categoryTree.value as CategoryTreeNode[]) : [];
  const countyList = counties.status === "fulfilled" ? (counties.value as County[]) : [];

  const session = await getSession().catch(() => null);
  const favoritedIds = session ? await getFavoritedListingIds(session).catch(() => new Set<string>()) : new Set<string>();

  const filteredTree = family
    ? tree
        .filter((cat) => cat.listing_type === family)
        .map((cat) => ({
          ...cat,
          subcategories: cat.subcategories.filter((sub) => sub.listing_type === family),
        }))
    : tree;

  return (
    <div className={styles.page}>
      <PageHeader
        title={heading.title}
        description={heading.description}
      />

      <div className={styles.layout}>
        <FilterSidebar
          categoryTree={filteredTree}
          counties={countyList}
          currentFilters={{
            q: params.q,
            category: params.category,
            county: params.county,
            locality: params.locality,
            minPrice: params.minPrice,
            maxPrice: params.maxPrice,
            sellerType: params.sellerType,
            condition: params.condition,
            sort: params.sort,
            attributes: params.attributes,
          }}
        />

        <main className={styles.main}>
          {listings.results.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No listings found"
              message="Try broadening your filters or searching with different keywords."
              action={
                <Button as="link" href="/marketplace" variant="secondary" size="md">
                  Clear filters
                </Button>
              }
            />
          ) : (
            <>
              <div className={styles.resultsMeta}>
                <span>{listings.pagination.total} listings found</span>
              </div>
              <div className={styles.grid}>
                {listings.results.map((listing: ListingSummary) => (
                  <ListingCard key={listing.id} listing={listing} initialIsFavorited={favoritedIds.has(listing.id)} />
                ))}
              </div>
              {listings.pagination.totalPages > 1 && (
                <nav className={styles.pagination}>
                  {Array.from({ length: listings.pagination.totalPages }, (_, i) => i + 1)
                    .filter((p) => Math.abs(p - page) <= 2 || p === 1 || p === listings.pagination.totalPages)
                    .map((p, i, arr) => (
                      <span key={p} className={styles.paginationItems}>
                        {i > 0 && arr[i - 1] !== p - 1 && <span className={styles.ellipsis}>…</span>}
                        <a
                          href={`/marketplace?${buildPageUrl(params, p)}`}
                          className={`${styles.pageLink} ${p === page ? styles.pageActive : ""}`}
                        >
                          {p}
                        </a>
                      </span>
                    ))}
                </nav>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

function buildPageUrl(params: SearchParams, page: number): string {
  const url = new URLSearchParams();
  if (params.q) url.set("q", params.q);
  if (params.category) url.set("category", params.category);
  if (params.subcategory) url.set("subcategory", params.subcategory);
  if (params.county) url.set("county", params.county);
  if (params.locality) url.set("locality", params.locality);
  if (params.minPrice) url.set("minPrice", params.minPrice);
  if (params.maxPrice) url.set("maxPrice", params.maxPrice);
  if (params.sellerType) url.set("sellerType", params.sellerType);
  if (params.condition) url.set("condition", params.condition);
  if (params.sort) url.set("sort", params.sort);
  if (params.family) url.set("family", params.family);
  url.set("page", String(page));
  return url.toString();
}