import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  simplifiedOnboarding,
  buyerOnboarding,
  sellerOnboarding,
  supplierOnboarding,
  professionalOnboarding,
  institutionOnboarding,
  listingContextOnboarding,
} from "@/services/onboarding.service";
import type {
  ProgressiveOnboardingInput,
  BuyerOnboardingInput,
  SellerOnboardingInput,
  SupplierOnboardingInput,
  ProfessionalOnboardingInput,
  InstitutionOnboardingInput,
} from "@/schemas/onboarding.schema";
import type { ListingContextOnboardingInput } from "@/schemas/onboarding-listing.schema";

function useOnboardingMutation() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["profile"] });
    queryClient.invalidateQueries({ queryKey: ["credits"] });
  };
  return { queryClient, invalidate };
}

export function useSimplifiedOnboarding() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: ProgressiveOnboardingInput) => {
      const result = await simplifiedOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}

export function useBuyerOnboarding() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: BuyerOnboardingInput) => {
      const result = await buyerOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}

export function useSellerOnboarding() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: SellerOnboardingInput) => {
      const result = await sellerOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}

export function useSupplierOnboarding() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: SupplierOnboardingInput) => {
      const result = await supplierOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}

export function useProfessionalOnboarding() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: ProfessionalOnboardingInput) => {
      const result = await professionalOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}

export function useInstitutionOnboarding() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: InstitutionOnboardingInput) => {
      const result = await institutionOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}
export function useCompleteListingContext() {
  const { invalidate } = useOnboardingMutation();
  return useMutation({
    mutationFn: async (input: ListingContextOnboardingInput) => {
      const result = await listingContextOnboarding(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Onboarding failed");
      }
      return result.data;
    },
    onSuccess: invalidate,
  });
}