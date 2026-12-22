import { apiPost } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Profile } from "@/types/auth.types";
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

export async function simplifiedOnboarding(input: ProgressiveOnboardingInput): Promise<ApiResult<Profile>> {
  const parsed = progressiveOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid onboarding input",
        statusCode: 422,
      },
    };
  }
  return apiPost<Profile>(endpoints.onboardingSimplified, parsed.data);
}

export async function buyerOnboarding(input: BuyerOnboardingInput): Promise<ApiResult<Profile>> {
  const parsed = buyerOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid input",
        statusCode: 422,
      },
    };
  }
  return apiPost<Profile>(endpoints.onboardingSimplified, parsed.data);
}

export async function sellerOnboarding(input: SellerOnboardingInput): Promise<ApiResult<Profile>> {
  const parsed = sellerOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid input",
        statusCode: 422,
      },
    };
  }
  return apiPost<Profile>(endpoints.onboardingSimplified, parsed.data);
}

export async function supplierOnboarding(input: SupplierOnboardingInput): Promise<ApiResult<Profile>> {
  const parsed = supplierOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid input",
        statusCode: 422,
      },
    };
  }
  return apiPost<Profile>(endpoints.onboardingSimplified, parsed.data);
}

export async function professionalOnboarding(input: ProfessionalOnboardingInput): Promise<ApiResult<Profile>> {
  const parsed = professionalOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid input",
        statusCode: 422,
      },
    };
  }
  return apiPost<Profile>(endpoints.onboardingSimplified, parsed.data);
}

export async function institutionOnboarding(input: InstitutionOnboardingInput): Promise<ApiResult<Profile>> {
  const parsed = institutionOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid input",
        statusCode: 422,
      },
    };
  }
  return apiPost<Profile>(endpoints.onboardingSimplified, parsed.data);
}

export async function listingContextOnboarding(listingId: string, input: Record<string, unknown>): Promise<ApiResult<Profile>> {
  return apiPost<Profile>(endpoints.onboardingListingContext, { listing_id: listingId, ...input });
}