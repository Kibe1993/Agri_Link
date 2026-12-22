import type { ApiError } from "@/lib/api/types";

interface ErrorMapping {
  message: string;
  treatment: "inline" | "toast" | "redirect" | "blocking";
  redirect?: string;
}

const mappings: Record<string, ErrorMapping> = {
  ONBOARDING_PROFILE_INCOMPLETE: {
    message: "Please complete your profile first",
    treatment: "redirect",
    redirect: "/(onboarding)/profile",
  },
  ONBOARDING_LISTING_INCOMPLETE: {
    message: "Please complete the listing setup first",
    treatment: "redirect",
    redirect: "/(onboarding)/first-listing",
  },
  "validation.failed": {
    message: "Please check your input and try again",
    treatment: "inline",
  },
  "auth.unauthorized": {
    message: "Please sign in to continue",
    treatment: "redirect",
    redirect: "/(auth)/sign-in",
  },
  "search.failed": {
    message: "Search failed. Please try again.",
    treatment: "inline",
  },
  "publication.conditions.not.met": {
    message: "Listing cannot be published yet. Please review the requirements.",
    treatment: "blocking",
  },
  "payment.failed": {
    message: "Payment failed. Please try again.",
    treatment: "inline",
  },
  network: {
    message: "Network error. Check your connection and try again.",
    treatment: "toast",
  },
  unknown_error: {
    message: "Something went wrong. Please try again.",
    treatment: "toast",
  },
};

export function mapError(error: ApiError): ErrorMapping {
  return mappings[error.code] ?? {
    message: error.message,
    treatment: "toast",
  };
}