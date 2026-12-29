export type AccountType = "individual" | "business" | "service_provider";
export type Capability =
  | "buyer"
  | "individual_seller"
  | "business_seller"
  | "service_provider"
  | "supplier"
  | "institution_representative"
  | "organisation_administrator";
export type VerificationStatus =
  | "pending"
  | "verified"
  | "rejected"
  | "unverified"
  | "pending_verification"
  | "suspended";

export type Profile = {
  id: string;
  clerk_user_id: string;
  full_name: string | null;
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  email: string | null;
  profile_image_url: string | null;
  county_id: string | null;
  locality: string | null;
  account_type: AccountType | null;
  is_active: boolean;
  onboarding_completed: boolean;
  commercial_onboarding_completed: boolean;
  profile_completed: boolean;
  first_listing_onboarding_completed: boolean;
  marketplace_participation_categories: string[];
  profile_completed_at: string | null;
  first_listing_onboarding_at: string | null;
  agricultural_operating_location: string | null;
  whatsapp_number: string | null;
  alternative_contact_number: string | null;
  preferred_language: string | null;
  created_at: string;
  updated_at: string;
  username: string | null;
  profile_description: string | null;
  geo_entity_id: string | null;
  account_preferences: Record<string, unknown>;
  notification_preferences: Record<string, boolean> | null;
};

export type UserCapability = {
  id: string;
  profile_id: string;
  capability: Capability;
  created_at: string;
};

export type BusinessProfile = {
  id: string;
  profile_id: string;
  business_name: string;
  business_description: string | null;
  business_logo_url: string | null;
  business_phone: string | null;
  business_email: string | null;
  business_location: string | null;
  business_type: string | null;
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
};

export type County = {
  id: string;
  name: string;
  code: string;
  created_at: string;
};

export type Session = {
  clerkUserId: string;
  profile: Profile | null;
  role: string | null;
};

export class AuthorizationError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = statusCode;
  }
}

export class NotFoundError extends Error {
  readonly statusCode: number;
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
    this.statusCode = 404;
  }
}