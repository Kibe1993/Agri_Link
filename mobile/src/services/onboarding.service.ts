import { apiPost, fail } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import {
  progressiveOnboardingSchema,
  buyerOnboardingSchema,
  sellerOnboardingSchema,
  supplierOnboardingSchema,
  professionalOnboardingSchema,
  institutionOnboardingSchema,
} from "@/schemas/onboarding.schema";
import type {
  ProgressiveOnboardingInput,
  BuyerOnboardingInput,
  SellerOnboardingInput,
  SupplierOnboardingInput,
  ProfessionalOnboardingInput,
  InstitutionOnboardingInput,
} from "@/schemas/onboarding.schema";
import {
  listingContextOnboardingSchema,
  type ListingContextOnboardingInput,
} from "@/schemas/onboarding-listing.schema";

/** S17/S18: web returns {profileId} or {profileId, creditRules}, not Profile */
export type OnboardingResult = {
  profileId: string;
  creditRules?: unknown;
};

function validationError(message: string): ApiResult<OnboardingResult> {
  return {
    ok: false,
    data: null,
    error: {
      code: "validation.failed",
      message,
      statusCode: 422,
    },
  };
}

export async function simplifiedOnboarding(input: ProgressiveOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = progressiveOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid onboarding input");
  }

  // L-05: Split full_name into first_name + last_name for web API contract
  const parts = parsed.data.full_name.trim().split(/\s+/);
  const first_name = parts[0] ?? parsed.data.full_name;
  const last_name = parts.slice(1).join(" ") || first_name;

  // Only send fields the web simplifiedOnboardingSchema recognizes
  const payload = {
    first_name,
    last_name,
    phone_number: parsed.data.phone_number,
    county_id: parsed.data.county_id,
    locality: parsed.data.locality ?? undefined,
    email: parsed.data.email ?? undefined,
  };

  return apiPost<OnboardingResult>(endpoints.onboardingSimplified, payload);
}

export async function buyerOnboarding(input: BuyerOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = buyerOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return apiPost<OnboardingResult>(endpoints.onboardingSimplified, parsed.data);
}

export async function sellerOnboarding(input: SellerOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = sellerOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return apiPost<OnboardingResult>(endpoints.onboardingSimplified, parsed.data);
}

export async function supplierOnboarding(input: SupplierOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = supplierOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return apiPost<OnboardingResult>(endpoints.onboardingSimplified, parsed.data);
}

export async function professionalOnboarding(input: ProfessionalOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = professionalOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return apiPost<OnboardingResult>(endpoints.onboardingSimplified, parsed.data);
}

export async function institutionOnboarding(input: InstitutionOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = institutionOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid input");
  }
  return apiPost<OnboardingResult>(endpoints.onboardingSimplified, parsed.data);
}

export async function listingContextOnboarding(input: ListingContextOnboardingInput): Promise<ApiResult<OnboardingResult>> {
  const parsed = listingContextOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return validationError(parsed.error.issues[0]?.message ?? "Invalid listing context input");
  }
  return apiPost<OnboardingResult>(endpoints.onboardingListingContext, parsed.data);
}