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
  | "start_discussion"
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

export type PricingSnapshot = {
  bracket_id: string;
  bracket_name: CommercialBracketName;
  token_rate: number;
  currency: string;
  activity: PostingActivity;
  captured_at: string;
};

export type ActivityWorkflow = {
  activity: PostingActivity;
  label: string;
  description: string;
  icon: string;
  requiresPayment: boolean;
  requiresVerification: boolean;
  allowsOrganisation: boolean;
  requiredFields: string[];
  optionalFields: string[];
  verificationRequirements: string[];
  pricingImplication: "free" | "paid" | "variable";
  defaultBracketHint: CommercialBracketName | null;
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