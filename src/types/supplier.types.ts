import type { BusinessProfile } from "@/types/auth.types";
import type { ListingSummary } from "@/types/search.types";

export type SupplierProfile = {
  profile_id: string;
  full_name: string | null;
  profile_image_url: string | null;
  phone_number: string | null;
  email: string | null;
  county_id: string | null;
  locality: string | null;
  business_profile: BusinessProfile | null;
  organisation_id: string | null;
  supplied_category_ids: string[];
  verification_status: string;
};

export type SupplierStorefront = {
  profile_id: string;
  business_name: string;
  business_description: string | null;
  business_logo_url: string | null;
  business_phone: string | null;
  business_email: string | null;
  business_location: string | null;
  business_type: string | null;
  verification_status: string;
  full_name: string | null;
  profile_image_url: string | null;
  locality: string | null;
  county_name: string | null;
  member_since: string;
  products: ListingSummary[];
  product_categories: Array<{ id: string; name: string; slug: string }>;
};

export type SupplierOnboardingInput = {
  full_name: string;
  phone_number: string;
  email?: string;
  county_id: string;
  locality?: string;
  business_name: string;
  business_type?: string;
  business_phone: string;
  business_email: string;
  business_location: string;
  business_description?: string;
  supplied_categories?: string[];
  create_organisation?: boolean;
};

export type SupplierProductSummary = {
  id: string;
  slug: string;
  title: string;
  reference: string;
  price: number;
  price_unit: string | null;
  status: string;
  moderation_status: string;
  views_count: number;
  category_id: string;
  category_name: string;
  created_at: string;
  expires_at: string | null;
};