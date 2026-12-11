export type BuyerRequestStatus = "active" | "paused" | "fulfilled" | "expired" | "deleted";

export type BuyerRequest = {
  id: string;
  profile_id: string;
  category_id: string;
  title: string;
  description: string | null;
  quantity: number | null;
  quantity_unit: string | null;
  minimum_budget: number | null;
  maximum_budget: number | null;
  county_id: string | null;
  locality: string | null;
  status: BuyerRequestStatus;
  expires_at: string;
  created_at: string;
  updated_at: string;
};

export type Favorite = {
  id: string;
  profile_id: string;
  listing_id: string;
  created_at: string;
};

export type ContactEvent = {
  id: string;
  listing_id: string;
  buyer_profile_id: string | null;
  contact_method: "telephone" | "whatsapp";
  visitor_identifier: string;
  created_at: string;
};

export type ListingView = {
  id: string;
  listing_id: string;
  viewer_profile_id: string | null;
  visitor_identifier: string;
  created_at: string;
};