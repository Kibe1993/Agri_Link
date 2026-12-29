import type { PostingActivity } from "./unified-profile.types";

export type ListingStatus =
  | "draft"
  | "awaiting_payment"
  | "payment_processing"
  | "pending_review"
  | "corrections_requested"
  | "active"
  | "rejected"
  | "sold"
  | "expired"
  | "paused"
  | "suspended";

export type ModerationStatus =
  | "pending_review"
  | "approved"
  | "rejected"
  | "corrections_requested";

export type ListingCondition = "new" | "used" | "refurbished" | "not_applicable";

export type PriceType = "fixed" | "quote";

export type Listing = {
  id: string;
  seller_profile_id: string;
  business_profile_id: string | null;
  category_id: string | null;
  location_id: string | null;
  title: string;
  slug: string;
  reference: string;
  description: string | null;
  price: number | null;
  price_type: PriceType;
  custom_category: string | null;
  currency: string;
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  condition: ListingCondition;
  attributes: Record<string, unknown>;
  status: ListingStatus;
  moderation_status: ModerationStatus;
  is_featured: boolean;
  published_at: string | null;
  expires_at: string | null;
  sold_at: string | null;
  last_availability_confirmed_at: string | null;
  views_count: number;
  contact_preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  commercial_classification: boolean | null;
  commercial_bracket_id: string | null;
  posting_activity: PostingActivity | null;
  payment_state: string | null;
  entitlement_state: string | null;
  verification_state: string | null;
  publication_state: string | null;
  pricing_snapshot: Record<string, unknown> | null;
  last_reclassified_at: string | null;
};

export type ListingImage = {
  id: string;
  listing_id: string;
  storage_path: string;
  image_url: string | null;
  thumbnail_url: string | null;
  display_order: number;
  is_primary: boolean;
  created_at: string;
};

export type ListingStatusHistory = {
  id: string;
  listing_id: string;
  from_status: ListingStatus | null;
  to_status: ListingStatus;
  changed_by: string;
  reason: string | null;
  created_at: string;
};

export type ListingWithRelations = Listing & {
  category: {
    id: string;
    name: string;
    slug: string;
  };
  listing_image: ListingImage[];
  seller: {
    id: string;
    full_name: string | null;
    profile_image_url: string | null;
  };
  location: {
    id: string;
    name: string;
  } | null;
};

export type ContactPreferences = {
  telephone: boolean;
  whatsapp: boolean;
};
export type PublishInput = {
  useCredit?: boolean;
  useSubscription?: boolean;
  /** Override phone number for M-Pesa STK push. */
  phone_number?: string;
};

export type PublishResult =
  | { status: "active"; message: string }
  | {
      status: "pending";
      paymentId: string;
      fee: number;
      customerMessage: string;
    };
/**
 * Row shape returned by `GET /api/profile/me/listings` for the authenticated
 * user's own listings. Matches the backend select list field-for-field
 * (see `src/app/api/profile/me/listings/route.ts`). The 200 response body is a
 * bare JSON array of these objects (not wrapped in `{ posts: [...] }`).
 *
 * Per spec §6.1: `created_at` is always present (UTC ISO-8601); all other
 * state columns are nullable. No `?` optional props — use explicit `| null`.
 */
export type MyListingSummary = {
  id: string;
  title: string;
  slug: string | null;
  price: number | null;
  currency: string | null;
  status: string | null;
  publication_state: string | null;
  payment_state: string | null;
  entitlement_state: string | null;
  verification_state: string | null;
  moderation_status: string | null;
  commercial_classification: string | null;
  commercial_bracket_id: string | null;
  created_at: string;
  updated_at: string | null;
};