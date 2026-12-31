import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import type { ListingSummary, PaginationMeta, SearchResult, SortOption, ListingDetail } from "@/types/search.types";
import type { Database, Json } from "@/types/database.types";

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
  isSupplier?: boolean;
  listingType?: string;
};

type SearchListingsRpcResult = {
  results: Array<{
    id: string;
    slug: string;
    title: string;
    description: string | null;
    price: number | null;
    price_unit: string | null;
    price_type: "fixed" | "quote";
    custom_category: string | null;
    display_category_name: string;
    condition: string;
    is_featured: boolean;
    created_at: string;
    category_id: string | null;
    category_name: string | null;
    category_slug: string | null;
    county_name: string | null;
    seller_profile_id: string;
    seller_type: string;
    seller_name: string | null;
    seller_avatar_url: string | null;
    primary_image_url: string | null;
    images: string[] | null;
    comment_count: number | null;
    favorite_count: number | null;
    dislike_count: number | null;
    relevance_score: number;
  }>;
  total: number;
};

type RawListingRow = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number | null;
  price_unit: string | null;
  price_type: "fixed" | "quote";
  custom_category: string | null;
  condition: string;
  is_featured: boolean;
  created_at: string;
  seller_profile_id: string | null;
  category: { id: string; name: string; slug: string } | null;
  seller: { id: string; account_type: string; full_name: string | null; profile_image_url: string | null } | null;
  location: { name: string } | null;
  listing_image: Array<{ image_url: string | null; is_primary: boolean; display_order: number }> | null;
};

const listingSummarySelect = `
  id,
  slug,
  title,
  description,
  price,
  price_unit,
  price_type,
  custom_category,
  condition,
  is_featured,
  created_at,
  seller_profile_id,
  category:category_id ( id, name, slug ),
  seller:seller_profile_id ( id, account_type, full_name, profile_image_url ),
  location:location_id ( name ),
  listing_image!left ( image_url, is_primary, display_order )
`;

// Seller privacy: geo_point (exact coordinates) is intentionally excluded from
// this select — coordinates are used only for radius search, never exposed publicly.
// geo_entity (general locality) is included for display. §5.3.1 R13, R15, R16.
//
// Seller profile is NOT embedded via nested select because migration 105 dropped
// the public-read RLS policy on the profile table (replaced with profile_public
// view for PII safety). The nested seller:seller_profile_id select follows the FK
// to the profile table and returns null under anon RLS. Instead, seller data is
// fetched separately from the profile_public view via fetchSellerPublic().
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
  status,
  moderation_status,
  seller_profile_id,
  category:category_id ( id, name, slug ),
  location:location_id ( id, name ),
  geo_entity:geo_entity_id ( id, name ),
  listing_image ( id, image_url, is_primary, display_order )
`;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type SellerPublic = {
  id: string;
  full_name: string | null;
  profile_image_url: string | null;
  account_type: string;
  phone_number?: string | null;
} | null;

async function fetchSellerPublic(sellerProfileId: string | null): Promise<SellerPublic> {
  if (!sellerProfileId) return null;
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("profile_public")
    .select("id, full_name, profile_image_url, account_type")
    .eq("id", sellerProfileId)
    .maybeSingle();
  return data as SellerPublic;
}

/**
 * Fetch a seller's contact phone number using the service-role client
 * (bypasses RLS). Falls back through phone_number → whatsapp_number →
 * alternative_contact_number. Returns null if none are set or the
 * service-role client is unavailable.
 *
 * Server-only. Caller must ensure the viewer is authenticated.
 */
export async function fetchSellerPhoneNumber(sellerProfileId: string | null): Promise<string | null> {
  if (!sellerProfileId) return null;
  try {
    const supabase = await getSupabaseServiceRole();
    const { data } = await supabase
      .from("profile")
      .select("phone_number, whatsapp_number, alternative_contact_number")
      .eq("id", sellerProfileId)
      .maybeSingle();
    const row = data as { phone_number: string | null; whatsapp_number: string | null; alternative_contact_number: string | null } | null;
    if (!row) return null;
    return row.phone_number ?? row.whatsapp_number ?? row.alternative_contact_number ?? null;
  } catch {
    // Service client unavailable — return null
    return null;
  }
}

async function enrichListingWithSeller<T extends { seller_profile_id: string | null; seller?: unknown }>(
  listing: T,
): Promise<Omit<T, "seller_profile_id" | "seller"> & { seller: SellerPublic }> {
  const { seller_profile_id, seller: _existing, ...rest } = listing;
  const seller = await fetchSellerPublic(seller_profile_id);
  return { ...rest, seller } as Omit<T, "seller_profile_id" | "seller"> & { seller: SellerPublic };
}

function mapToListingSummaries(data: unknown[]): ListingSummary[] {
  return data.map((row) => {
    const r = row as RawListingRow;
    const images = r.listing_image ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];
    const imageUrls = images
      .sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0) || a.display_order - b.display_order)
      .slice(0, 4)
      .map((img) => img.image_url)
      .filter((url): url is string => url !== null);
    return {
      id: r.id,
      slug: r.slug,
      title: r.title,
      price: r.price !== null ? Number(r.price) : null,
      price_unit: r.price_unit,
      price_type: r.price_type,
      custom_category: r.custom_category,
      display_category_name: r.custom_category ?? r.category?.name ?? "",
      category_id: r.category?.id ?? null,
      category_name: r.category?.name ?? null,
      category_slug: r.category?.slug ?? null,
      county_name: r.location?.name ?? null,
      locality: null,
      seller_type: r.seller?.account_type ?? "individual",
      seller_profile_id: r.seller_profile_id ?? r.seller?.id ?? "",
      is_featured: r.is_featured,
      primary_image_url: primaryImage?.image_url ?? null,
      images: imageUrls,
      condition: r.condition,
      created_at: r.created_at,
      description: r.description ?? null,
      seller_name: r.seller?.full_name ?? null,
      seller_avatar_url: r.seller?.profile_image_url ?? null,
      comment_count: 0,
      favorite_count: 0,
      dislike_count: 0,
    };
  });
}

function visibleExpiresAtFilter(): string {
  const now = new Date().toISOString();
  return `expires_at.is.null,expires_at.gt.${now}`;
}

async function processSearchResult(
  result: SearchListingsRpcResult,
  params: SearchParams,
  page: number,
  pageSize: number,
): Promise<SearchResult> {
  let rows = result.results;
  let total = result.total ?? 0;

  if (params.isSupplier) {
    const supplierIds = await getSupplierProfileIds(rows.map((r) => r.seller_profile_id));
    rows = rows.filter((r) => supplierIds.has(r.seller_profile_id));
    total = rows.length;
  }

  const totalPages = Math.ceil(total / pageSize);

  const results: ListingSummary[] = rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description ?? null,
    price: row.price !== null ? Number(row.price) : null,
    price_unit: row.price_unit,
    price_type: row.price_type,
    custom_category: row.custom_category,
    display_category_name: row.display_category_name,
    category_id: row.category_id ?? null,
    category_name: row.category_name ?? null,
    category_slug: row.category_slug ?? null,
    county_name: row.county_name,
    locality: null,
    seller_type: row.seller_type,
    seller_profile_id: row.seller_profile_id,
    seller_name: row.seller_name ?? null,
    seller_avatar_url: row.seller_avatar_url ?? null,
    is_featured: row.is_featured,
    primary_image_url: row.primary_image_url,
    images: row.images ?? [],
    comment_count: row.comment_count ?? 0,
    favorite_count: row.favorite_count ?? 0,
    dislike_count: row.dislike_count ?? 0,
    condition: row.condition,
    created_at: row.created_at,
    relevance_score: row.relevance_score,
  }));

  const pagination: PaginationMeta = { total, page, pageSize, totalPages };
  return { results, pagination };
}

export async function searchListings(params: SearchParams): Promise<SearchResult> {
  const supabase = await getSupabasePublic();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));

  const { data, error } = await supabase.rpc("search_listings", {
    p_query: params.q ?? undefined,
    p_category_id: params.category ?? undefined,
    p_subcategory_id: params.subcategory ?? undefined,
    p_county: params.county ?? undefined,
    p_locality: params.locality ?? undefined,
    p_min_price: params.minPrice ?? undefined,
    p_max_price: params.maxPrice ?? undefined,
    p_seller_type: params.sellerType ?? undefined,
    p_condition: params.condition ?? undefined,
    p_sort: params.sort ?? "recent",
    p_page: page,
    p_page_size: pageSize,
    p_attributes: params.attributes as unknown as Json,
    p_radius_km: params.radiusKm ?? undefined,
    p_origin: params.originLat != null && params.originLng != null
      ? `POINT(${params.originLng} ${params.originLat})`
      : null,
    p_preferences: params.preferences ?? null,
    ...(params.listingType ? { p_listing_type: params.listingType } : {}),
  });

  if (error || !data) {
    if (params.listingType && error && typeof error === "object" && "code" in error && (error.code === "PGRST202" || error.code === "PGRST203")) {
      const { data: fallbackData, error: fallbackError } = await supabase.rpc("search_listings", {
        p_query: params.q ?? undefined,
        p_category_id: params.category ?? undefined,
        p_subcategory_id: params.subcategory ?? undefined,
        p_county: params.county ?? undefined,
        p_locality: params.locality ?? undefined,
        p_min_price: params.minPrice ?? undefined,
        p_max_price: params.maxPrice ?? undefined,
        p_seller_type: params.sellerType ?? undefined,
        p_condition: params.condition ?? undefined,
        p_sort: params.sort ?? "recent",
        p_page: page,
        p_page_size: pageSize,
        p_attributes: params.attributes as unknown as Json,
        p_radius_km: params.radiusKm ?? undefined,
        p_origin: params.originLat != null && params.originLng != null
          ? `POINT(${params.originLng} ${params.originLat})`
          : null,
        p_preferences: params.preferences ?? null,
      });
      if (fallbackError || !fallbackData) {
        console.error("search.service: fallback search_listings RPC failed", {
          error: fallbackError,
          listingType: params.listingType,
        });
        return { results: [], pagination: { total: 0, page, pageSize, totalPages: 0 } };
      }
      return processSearchResult(fallbackData as SearchListingsRpcResult, params, page, pageSize);
    }
    console.error("search.service: search_listings RPC failed", {
      error,
      listingType: params.listingType,
    });
    return { results: [], pagination: { total: 0, page, pageSize, totalPages: 0 } };
  }

  return processSearchResult(data as SearchListingsRpcResult, params, page, pageSize);
}

async function getSupplierProfileIds(profileIds: string[]): Promise<Set<string>> {
  if (profileIds.length === 0) return new Set();
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("user_capability")
    .select("profile_id")
    .in("profile_id", profileIds)
    .eq("capability", "supplier");
  return new Set((data ?? []).map((r) => r.profile_id));
}

export async function listSuppliers(limit = 20): Promise<Array<{
  profile_id: string;
  business_name: string;
  business_logo_url: string | null;
  verification_status: string;
  county_name: string | null;
  product_count: number;
}>> {
  const supabase = await getSupabasePublic();
  const { data: capabilities } = await supabase
    .from("user_capability")
    .select("profile_id")
    .eq("capability", "supplier")
    .limit(limit);

  if (!capabilities || capabilities.length === 0) return [];

  const profileIds = capabilities.map((c) => c.profile_id);

  const { data: businesses } = await supabase
    .from("business_profile")
    .select("profile_id, business_name, business_logo_url, verification_status")
    .in("profile_id", profileIds);

  if (!businesses) return [];

  const now = new Date().toISOString();
  const { data: supplierListings } = await supabase
    .from("listing")
    .select("seller_profile_id")
    .in("seller_profile_id", profileIds)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(`expires_at.is.null,expires_at.gt.${now}`);

  const countMap = new Map<string, number>();
  for (const row of supplierListings ?? []) {
    countMap.set(row.seller_profile_id, (countMap.get(row.seller_profile_id) ?? 0) + 1);
  }

  return businesses
    .map((biz) => ({
      profile_id: biz.profile_id,
      business_name: biz.business_name,
      business_logo_url: biz.business_logo_url,
      verification_status: biz.verification_status,
      county_name: null,
      product_count: countMap.get(biz.profile_id) ?? 0,
    }))
    .filter((r) => r.product_count > 0)
    .sort((a, b) => b.product_count - a.product_count);
}

/**
 * Fetch listing images from entity_media (the current media table) and
 * override listing.listing_image. The legacy listing_image table is empty
 * for listings created with the new media upload system (migration 126+).
 * entity_media has RLS allowing anon reads for active+approved listings
 * and owner reads for any state.
 */
async function enrichWithEntityMediaImages(
  supabase: Awaited<ReturnType<typeof getSupabasePublic>>,
  listingId: string,
  listing: ListingDetail,
): Promise<void> {
  const { data: media } = await supabase
    .from("entity_media")
    .select("id, public_url, is_primary, display_order")
    .eq("entity_type", "listing")
    .eq("entity_id", listingId)
    .order("display_order", { ascending: true });

  if (media && media.length > 0) {
    listing.listing_image = (
      media as Array<{ id: string; public_url: string | null; is_primary: boolean; display_order: number }>
    ).map((m) => ({
      id: m.id,
      image_url: m.public_url,
      is_primary: m.is_primary,
      display_order: m.display_order,
    }));
  }
}

export async function getListingBySlug(slug: string): Promise<ListingDetail | null> {
  const supabase = await getSupabasePublic();
  const isUuid = UUID_RE.test(slug);
  const query = supabase
    .from("listing")
    .select(listingDetailSelect)
    .eq(isUuid ? "id" : "slug", slug)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .or(visibleExpiresAtFilter())
    .maybeSingle();
  const { data, error } = await query;

  if (error || !data) return null;
  const rawData = data as { id: string; seller_profile_id: string | null };
  const listing = (await enrichListingWithSeller(rawData)) as ListingDetail;
  await enrichWithEntityMediaImages(supabase, rawData.id, listing);
  return listing;
}

export async function getListingBySlugForOwner(slug: string): Promise<ListingDetail | null> {
  const supabase = await getSupabaseAuthenticated();
  const isUuid = UUID_RE.test(slug);
  const { data, error } = await supabase
    .from("listing")
    .select(`${listingDetailSelect}, status, moderation_status`)
    .eq(isUuid ? "id" : "slug", slug)
    .maybeSingle();

  if (error || !data) return null;
  const rawData = data as { id: string; seller_profile_id: string | null };
  const listing = (await enrichListingWithSeller(rawData)) as ListingDetail;
  await enrichWithEntityMediaImages(supabase, rawData.id, listing);
  return listing;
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
  const listing = (await enrichListingWithSeller(data as { seller_profile_id: string | null })) as ListingDetail;
  await enrichWithEntityMediaImages(supabase, id, listing);
  return listing;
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

export type ServiceOfferingSearchResult = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number | null;
  pricing_model: string;
  created_at: string;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  provider_profile_id: string | null;
};

export type ServiceOfferingSearchParams = {
  q?: string;
  category?: string;
  county?: string;
  pricingModel?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  limit?: number;
  offset?: number;
};

export async function searchServiceOfferings(
  params: ServiceOfferingSearchParams,
): Promise<{ results: ServiceOfferingSearchResult[]; total: number }> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase.rpc("search_service_offerings", {
    p_query: params.q ?? null,
    p_category_id: params.category ?? null,
    p_county_id: params.county ?? null,
    p_pricing_model: params.pricingModel ?? null,
    p_min_price: params.minPrice ?? null,
    p_max_price: params.maxPrice ?? null,
    p_sort: params.sort ?? "recent",
    p_limit: params.limit ?? 20,
    p_offset: params.offset ?? 0,
  } as unknown as Database["public"]["Functions"]["search_service_offerings"]["Args"]);

  if (error) throw new SearchError(`Service search failed: ${error.message}`);
  const response = data as { data: ServiceOfferingSearchResult[]; total: number } | null;
  return {
    results: response?.data ?? [],
    total: response?.total ?? 0,
  };
}

export type InstitutionalOfferingSearchResult = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  offering_type: string;
  loan_amount_min: number | null;
  loan_amount_max: number | null;
  interest_rate_min: number | null;
  interest_rate_max: number | null;
  application_method: string;
  external_application_url: string | null;
  created_at: string;
  category_id: string | null;
  category_name: string | null;
  category_slug: string | null;
  organisation_id: string;
  organisation_name: string;
  verification_status: string;
};

export type InstitutionalOfferingSearchParams = {
  q?: string;
  category?: string;
  institutionType?: string;
  offeringType?: string;
  minLoanAmount?: number;
  maxLoanAmount?: number;
  county?: string;
  sort?: string;
  limit?: number;
  offset?: number;
};

export async function searchInstitutionalOfferings(
  params: InstitutionalOfferingSearchParams,
): Promise<{ results: InstitutionalOfferingSearchResult[]; total: number }> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase.rpc("search_institutional_offerings", {
    p_query: params.q ?? null,
    p_category_id: params.category ?? null,
    p_institution_type: params.institutionType ?? null,
    p_offering_type: params.offeringType ?? null,
    p_min_loan_amount: params.minLoanAmount ?? null,
    p_max_loan_amount: params.maxLoanAmount ?? null,
    p_county_id: params.county ?? null,
    p_sort: params.sort ?? "recent",
    p_limit: params.limit ?? 20,
    p_offset: params.offset ?? 0,
  } as unknown as Database["public"]["Functions"]["search_institutional_offerings"]["Args"]);

  if (error) throw new SearchError(`Institutional search failed: ${error.message}`);
  const response = data as { data: InstitutionalOfferingSearchResult[]; total: number } | null;
  return {
    results: response?.data ?? [],
    total: response?.total ?? 0,
  };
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

