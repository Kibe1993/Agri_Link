export type ListingSummary = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  price: number | null;
  price_type: "fixed" | "quote" | null;
  price_unit: string | null;
  custom_category: string | null;
  display_category_name: string;
  category_id: string;
  category_name: string;
  category_slug: string;
  county_name: string | null;
  locality: string | null;
  seller_type: string;
  seller_profile_id: string;
  seller_name: string | null;
  seller_avatar_url: string | null;
  is_featured: boolean;
  primary_image_url: string | null;
  images?: string[];
  comment_count: number;
  favorite_count: number;
  dislike_count: number;
  condition: string;
  created_at: string;
  relevance_score?: number;
};

export type PaginationMeta = {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type SearchPreferences = {
  radius_km?: number;
  lat?: number;
  lng?: number;
  preferred_county?: string;
};

export type SearchResult = {
  results: ListingSummary[];
  pagination: PaginationMeta;
  alternatives?: ListingSummary[];
  secondarySuggestions?: ListingSummary[];
};

export type SortOption = "recent" | "price_low" | "price_high" | "relevant" | "featured";

export type ListingDetail = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  condition: string;
  attributes: Record<string, unknown>;
  is_featured: boolean;
  created_at: string;
  category: { id: string; name: string; slug: string } | null;
  seller: { id: string; full_name: string | null; profile_image_url: string | null; account_type: string; phone_number?: string | null } | null;
  location: { id: string; name: string } | null;
  geo_entity: { id: string; name: string } | null;
  listing_image: Array<{ id: string; image_url: string | null; thumbnail_url: string | null; is_primary: boolean; display_order: number }>;
  contact_preferences?: { telephone: boolean; whatsapp: boolean } | null;
  status?: string;
  moderation_status?: string;
};