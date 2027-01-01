export type CommercialBracketName =
  | "farmer_producer"
  | "supplier_dealer"
  | "service_provider"
  | "institution_financial";

export type PostingActivity =
  | "sell_produce"
  | "sell_livestock"
  | "advertise_inputs"
  | "advertise_equipment"
  | "offer_service"
  | "publish_institutional_offering"

  | "other";

export type ActivityLabel =
  | "farmer_livestock_keeper"
  | "produce_trader"
  | "input_supplier"
  | "equipment_dealer"
  | "service_provider"
  | "cooperative_sacco"
  | "agricultural_institution"
  | "other";

export type PaymentState = "unpaid" | "pending" | "paid" | "failed" | "refunded" | "reversed";
export type EntitlementState = "not_applicable" | "eligible" | "consumed" | "exhausted";
export type VerificationState = "unverified" | "pending" | "verified" | "rejected";
export type PublicationState = "draft" | "unpublished" | "published" | "paused" | "expired";

export type CommercialBracket = {
  id: string;
  name: CommercialBracketName;
  display_name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
};

export type CommercialBracketSummary = Pick<CommercialBracket, "id" | "name" | "display_name">;

export type BracketTokenRate = {
  id: string;
  bracket_id: string;
  activity: PostingActivity;
  token_rate: number;
  credit_cost: number;
  currency: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
};

export type CategoryBracketMapping = {
  id: string;
  category_id: string;
  bracket_id: string;
  activity: PostingActivity;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
};

export type ProfileActivity = {
  id: string;
  profile_id: string;
  activity: ActivityLabel;
  created_at: string;
};

export type SavedSeller = {
  id: string;
  profile_id: string;
  seller_profile_id: string;
  created_at: string;
};

export type PricingSnapshot = {
  bracket_id: string;
  bracket_name: CommercialBracketName;
  token_rate: number;
  currency: string;
  activity: PostingActivity;
  captured_at: string;
};

export type ClassificationResult = {
  isCommercial: boolean;
  bracket: CommercialBracket | null;
  reason: string;
  source: "category_mapping" | "community_activity" | "unmapped" | "ambiguous";
};

export type MaterialChangeResult = {
  isMaterial: boolean;
  changedFields: string[];
};

export type ActivityWorkflow = {
  activity: PostingActivity;
  label: string;
  description: string;
  icon: string;
  requiresPayment: boolean;
  requiresVerification: boolean;
  allowsOrganisation: boolean;
  allowsQuote: boolean;
  requiredFields: string[];
  optionalFields: string[];
  verificationRequirements: string[];
  pricingImplication: "free" | "paid" | "variable";
  defaultBracketHint: CommercialBracketName | null;
};

export type StateValidationResult = {
  valid: boolean;
  reason?: string;
};

export type ProfileOverview = {
  id: string;
  username: string | null;
  full_name: string | null;
  profile_image_url: string | null;
  profile_description: string | null;
  locality: string | null;
  county_id: string | null;
  phone_number: string | null;
  email: string | null;
  account_type: string | null;
  is_active: boolean;
  onboarding_completed: boolean;
  profile_completed: boolean;
  first_listing_onboarding_completed: boolean;
  created_at: string;
  verification_state: VerificationState | null;
  activities: ActivityLabel[];
  listingCounts: {
    total: number;
    published: number;
    draft: number;
    expired: number;
    rejected: number;
  };
  creditBalance?: number;
  subscriptionStatus?: {
    plan: string | null;
    expiresAt: string | null;
    isActive: boolean;
  };
  paymentStats?: {
    total: number;
    successful: number;
    pending: number;
    failed: number;
  };
};

export type MarketplaceActivity =
  | "sell_produce"
  | "sell_livestock"
  | "sell_inputs"
  | "offer_services"
  | "sell_equipment"
  | "buy_produce"
  | "other";

export type ParticipationMode = "individual" | "business";

export type CreditRule = {
  bracketId: string;
  bracketName: string;
  activity: string;
  tokenRate: number;
  currency: string;
  isApplicable: boolean;
};

export type ProfilePublic = {
  id: string;
  username: string;
  full_name: string | null;
  profile_image_url: string | null;
  profile_description: string | null;
  locality: string | null;
  county_id: string | null;
  is_active: boolean;
  profile_completed: boolean;
  created_at: string;
  verification_state: VerificationState | null;
  activities: ActivityLabel[];
  publicListingCount: number;
};

export type ProfileRouteResult = {
  profile: ProfilePublic;
  isOwner: boolean;
  viewMode: "owner" | "visitor";
};