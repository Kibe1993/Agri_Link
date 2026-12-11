export type ListingSummary = {
  id: string;
  slug: string;
  title: string;
  price: number;
  price_unit: string | null;
  category_id: string;
  category_name: string;
  category_slug: string;
  county_name: string | null;
  locality: string | null;
  seller_type: string;
  seller_profile_id: string;
  is_featured: boolean;
  primary_image_url: string | null;
  condition: string;
  created_at: string;
};

export type PaginationMeta = {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type SearchResult = {
  results: ListingSummary[];
  pagination: PaginationMeta;
};

export type SortOption = "recent" | "price_low" | "price_high" | "relevant";