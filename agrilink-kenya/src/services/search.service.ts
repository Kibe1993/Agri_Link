import { getSupabaseServer } from "@/lib/supabase/server";
import type { ListingSummary, PaginationMeta, SearchResult, SortOption } from "@/types/search.types";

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
};

export async function searchListings(params: SearchParams): Promise<SearchResult> {
  const supabase = await getSupabaseServer();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  let query = supabase
    .from("listing")
    .select(
      `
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
      `,
      { count: "exact" },
    )
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });

  if (params.q) {
    query = query.or(`title.ilike.%${params.q}%,description.ilike.%${params.q}%`);
  }
  if (params.category) {
    query = query.eq("category_id", params.category);
  }
  if (params.subcategory) {
    query = query.eq("category_id", params.subcategory);
  }
  if (params.county) {
    query = query.eq("location_id", params.county);
  }
  if (params.locality) {
    query = query.ilike("description", `%${params.locality}%`);
  }
  if (params.minPrice !== undefined) {
    query = query.gte("price", params.minPrice);
  }
  if (params.maxPrice !== undefined) {
    query = query.lte("price", params.maxPrice);
  }
  if (params.condition) {
    query = query.eq("condition", params.condition as "new" | "used" | "refurbished" | "not_applicable");
  }

  switch (params.sort) {
    case "price_low":
      query = query.order("price", { ascending: true });
      break;
    case "price_high":
      query = query.order("price", { ascending: false });
      break;
    case "relevant":
      query = query.order("is_featured", { ascending: false }).order("created_at", { ascending: false });
      break;
    default:
      query = query.order("is_featured", { ascending: false }).order("created_at", { ascending: false });
  }

  query = query.range(offset, offset + pageSize - 1);

  const { data, count, error } = await query;

  if (error || !data) {
    return { results: [], pagination: { total: 0, page, pageSize, totalPages: 0 } };
  }

  const total = count ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  const results: ListingSummary[] = (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { id: string; name: string; slug: string } | null;
    const seller = r.seller as { id: string; account_type: string } | null;
    const location = r.location as { name: string } | null;
    const images = (r.listing_image as Array<{ image_url: string | null; is_primary: boolean; display_order: number }>) ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];

    return {
      id: r.id as string,
      slug: r.slug as string,
      title: r.title as string,
      price: Number(r.price),
      price_unit: r.price_unit as string | null,
      category_id: category?.id ?? "",
      category_name: category?.name ?? "",
      category_slug: category?.slug ?? "",
      county_name: location?.name ?? null,
      locality: null,
      seller_type: seller?.account_type ?? "individual",
      seller_profile_id: seller?.id ?? "",
      is_featured: r.is_featured as boolean,
      primary_image_url: primaryImage?.image_url ?? null,
      condition: r.condition as string,
      created_at: r.created_at as string,
    };
  });

  const pagination: PaginationMeta = { total, page, pageSize, totalPages };
  return { results, pagination };
}

export async function getListingBySlug(slug: string): Promise<unknown | null> {
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("listing")
    .select(
      `
        *,
        category:category_id ( * ),
        seller:seller_profile_id ( id, full_name, profile_image_url, account_type, county_id, created_at ),
        location:location_id ( id, name ),
        listing_image ( * )
      `,
    )
    .eq("slug", slug)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .maybeSingle();
  return data;
}

export async function getSimilarListings(categoryId: string, excludeId: string, limit = 12): Promise<ListingSummary[]> {
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("listing")
    .select(
      `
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
      `,
    )
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .eq("category_id", categoryId)
    .neq("id", excludeId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { id: string; name: string; slug: string } | null;
    const seller = r.seller as { id: string; account_type: string } | null;
    const location = r.location as { name: string } | null;
    const images = (r.listing_image as Array<{ image_url: string | null; is_primary: boolean }>) ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];

    return {
      id: r.id as string,
      slug: r.slug as string,
      title: r.title as string,
      price: Number(r.price),
      price_unit: r.price_unit as string | null,
      category_id: category?.id ?? "",
      category_name: category?.name ?? "",
      category_slug: category?.slug ?? "",
      county_name: location?.name ?? null,
      locality: null,
      seller_type: seller?.account_type ?? "individual",
      seller_profile_id: seller?.id ?? "",
      is_featured: r.is_featured as boolean,
      primary_image_url: primaryImage?.image_url ?? null,
      condition: r.condition as string,
      created_at: r.created_at as string,
    };
  });
}

export async function getRecentListings(limit = 8): Promise<ListingSummary[]> {
  const result = await searchListings({ pageSize: limit, sort: "recent" });
  return result.results;
}

export async function getSellerListings(sellerProfileId: string, limit = 20): Promise<ListingSummary[]> {
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("listing")
    .select(
      `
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
      `,
    )
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .eq("seller_profile_id", sellerProfileId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const category = r.category as { id: string; name: string; slug: string } | null;
    const seller = r.seller as { id: string; account_type: string } | null;
    const location = r.location as { name: string } | null;
    const images = (r.listing_image as Array<{ image_url: string | null; is_primary: boolean }>) ?? [];
    const primaryImage = images.find((img) => img.is_primary) ?? images[0];

    return {
      id: r.id as string,
      slug: r.slug as string,
      title: r.title as string,
      price: Number(r.price),
      price_unit: r.price_unit as string | null,
      category_id: category?.id ?? "",
      category_name: category?.name ?? "",
      category_slug: category?.slug ?? "",
      county_name: location?.name ?? null,
      locality: null,
      seller_type: seller?.account_type ?? "individual",
      seller_profile_id: seller?.id ?? "",
      is_featured: r.is_featured as boolean,
      primary_image_url: primaryImage?.image_url ?? null,
      condition: r.condition as string,
      created_at: r.created_at as string,
    };
  });
}