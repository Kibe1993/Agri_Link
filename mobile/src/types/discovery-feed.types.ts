export type FeedSource =
  | "saved_search_match"
  | "category_affinity"
  | "nearby"
  | "related_category"
  | "recent";

export type DiscoveryFeedItem = {
  listing_id: string;
  source: FeedSource;
  relevance_score: number;
  explanation: string;
  title: string;
  slug: string;
  price: number | null;
  price_type: "fixed" | "quote" | null;
  price_unit: string | null;
  primary_image_url: string | null;
  images?: string[];
  category_name: string;
  category_slug: string;
  created_at: string;
  description?: string | null;
  seller_name?: string | null;
  seller_avatar_url?: string | null;
  comment_count?: number;
  favorite_count?: number;
  dislike_count?: number;
};

export type DiscoveryFeedResult = {
  items: DiscoveryFeedItem[];
  has_history: boolean;
  page: number;
  page_size: number;
  has_more: boolean;
};