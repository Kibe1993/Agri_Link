import { getSupabasePublic } from "@/lib/supabase/public";
import type { ListingSummary, PaginationMeta, SearchResult, SortOption, ListingDetail } from "@/types/search.types";

export class SearchError extends Error {
  constructor(message: string, public override readonly cause?: unknown) {
    super(message);
    this.name = "SearchError";
  }
}

type SearchParams = {
  q?: string;
  category?: string;
  subcategory?: string;
  county?: string;
  locality?: string;
  minPrice?: number;
  maxPrice?: number;
  sellerType?: string;
  condition?: string;
  sort?: SortOption;
  page?: number;
  pageSize?: number;
  attributes?: Record<string, unknown>;
  radiusKm?: number;
  originLat?: number;
  originLng?: number;
  preferences?: { preferred_county?: string };
};

type SearchListingsRpcResult = {
  results: Array<{
    id: string;
    slug: string;
    title: string;
    price: number;
    price_unit: string | null;
    condition: string;
    is_featured: boolean;
    created_at: string;
    category_id: string | null;
    category_name: string | null;
    category_slug: string | null;
    county_name: string | null;
    seller_profile_id: string;
    seller_type: string;
    primary_image_url: string | null;
    relevance_score: number;
  }>;
  total: number;
};

type RawListingRow = {
  id: string;
  slug: string;
  title: string;
  price: number;
  price_unit: string | null;
  condition: string;
  is_featured: boolean;
  created_at: string;
  category: { id: string; name: string; slug: string } | null;
  seller: { id: string; account_type: string } | null;
  location: { name: string } | null;
  listing_image: Array<{ image_url: string | null; is_primary: boolean; display_order: number }> | null;
};

const listingSummarySelect = `
  id,
  slug,
  title,
  price,
  price_unit,
  condition,
  is_featured,
  created_at,
  category:category_id ( id, name, slug ),
  seller:seller_profile_id ( id, account_type ),
  location:location_id ( name ),
  listing_image!left ( image_url, is_primary, display_order )
`;

// Seller privacy: geo_point (exact coordinates) is intentionally excluded from
// this select — coordinates are used only for radius search, never exposed publicly.
// geo_entity (general locality) is included for display. §5.3.1 R13, R15, R16.
const listingDetailSelect = `
  id,
  title,
  description,
  price,
  price_unit,
  quantity_available,
  quantity_unit,
  condition,
  attributes,
  is_featured,
  created_at,
  category:category_id ( id, name, slug ),
  seller:seller_profile_id ( id, full_name, profile_image_url, account_type ),
  location:location_id ( id, name ),
  geo_entity:geo_entity_id ( id, name ),
  listing_image ( id, image_url, is_primary, display_order )
`;

function mapToListingSummaries(data: unknown[]): ListingSummary[] {
  return data.map((row) => {
    const r = row as RawListingRow;
    const images = r.listing_image ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      price: Number(r.price),
      price_unit: r.price_unit,
      category_id: r.category?.id ?? "",
      category_name: r.category?.name ?? "",
      category_slug: r.category?.slug ?? "",
      county_name: r.location?.name ?? null,
      locality: null,
      seller_type: r.seller?.account_type ?? "individual",
      seller_profile_id: r.seller?.id ?? "",
      is_featured: r.is_featured,
      primary_image_url: primaryImage?.image_url ?? null,
      condition: r.condition,
      created_at: r.created_at,
    };
  });
}

function visibleExpiresAtFilter(): string {
  const now = new Date().toISOString();
  return `expires_at.is.null,expires_at.gt.${now}`;
}

export async function searchListings(params: SearchParams): Promise<SearchResult> {
  const supabase = await getSupabasePublic();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));

  const { data, error } = await supabase.rpc("search_listings", {
    p_query: params.q ?? null,
    p_category_id: params.category ?? null,
    p_subcategory_id: params.subcategory ?? null,
    p_county: params.county ?? null,
    p_locality: params.locality ?? null,
    p_min_price: params.minPrice ?? null,
    p_max_price: params.maxPrice ?? null,
    p_seller_type: params.sellerType ?? null,
    p_condition: params.condition ?? null,
    p_sort: params.sort ?? "recent",
    p_page: page,
    p_page_size: pageSize,
    p_attributes: params.attributes ?? null,
    p_radius_km: params.radiusKm ?? null,
    p_origin: params.originLat != null && params.originLng != null
      ? `POINT(${params.originLng} ${params.originLat})`
      : null,
    p_preferences: params.preferences ?? null,
  });

  if (error || !data) {
    throw new SearchError("Search failed", error);
  }

  const result = data as SearchListingsRpcResult;
  const total = result.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  const results: ListingSummary[] = result.results.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    price: Number(row.price),
    price_unit: row.price_unit,
    category_id: row.category_id ?? "",
    category_name: row.category_name ?? "",
    category_slug: row.category_slug ?? "",
    county_name: row.county_name,
    locality: null,
    seller_type: row.seller_type,
    seller_profile_id: row.seller_profile_id,
    is_featured: row.is_featured,
    primary_image_url: row.primary_image_url,
    condition: row.condition,
    created_at: row.created_at,
    relevance_score: row.relevance_score,
  }));

  const pagination: PaginationMeta = { total, page, pageSize, totalPages };
  return { results, pagination };
}

export async function getListingBySlug(slug: string): Promise<ListingDetail | null> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("listing")
    .select(listingDetailSelect)
    .eq("slug", slug)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(visibleExpiresAtFilter())
    .maybeSingle();

  if (error || !data) return null;
  return data as ListingDetail;
}

export async function getVisibleListingById(id: string): Promise<ListingDetail | null> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("listing")
    .select(listingDetailSelect)
    .eq("id", id)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(visibleExpiresAtFilter())
    .maybeSingle();

  if (error || !data) return null;
  return data as ListingDetail;
}

export async function getRecentInCategory(categoryId: string, excludeId: string, limit = 12): Promise<ListingSummary[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("listing")
    .select(listingSummarySelect)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(visibleExpiresAtFilter())
    .eq("category_id", categoryId)
    .neq("id", excludeId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];
  return mapToListingSummaries(data as unknown[]);
}

export async function getRecentListings(limit = 8): Promise<ListingSummary[]> {
  const result = await searchListings({ pageSize: limit, sort: "recent" });
  return result.results;
}

export async function getSellerListings(sellerProfileId: string, limit = 20): Promise<ListingSummary[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("listing")
    .select(listingSummarySelect)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(visibleExpiresAtFilter())
    .eq("seller_profile_id", sellerProfileId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];
  return mapToListingSummaries(data as unknown[]);
}