import { apiGet, apiPatch, apiDelete } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Profile } from "@/types/auth.types";
import type { ProfileOverview, ProfileRouteResult } from "@/types/unified-profile.types";
import type { CreditSummary } from "@/types/credit.types";
import type { Payment } from "@/types/payment.types";

export async function getProfile(username: string): Promise<ApiResult<Profile>> {
  return apiGet<Profile>(endpoints.profile(username));
}

export async function getProfileOverview(username: string): Promise<ApiResult<ProfileOverview>> {
  return apiGet<ProfileOverview>(`${endpoints.profile(username)}/overview`);
}

export async function getPublicProfile(username: string): Promise<ApiResult<ProfileRouteResult>> {
  return apiGet<ProfileRouteResult>(`${endpoints.profile(username)}/public`);
}

export async function updateProfile(username: string, input: Partial<Profile>): Promise<ApiResult<Profile>> {
  return apiPatch<Profile>(endpoints.profile(username), input);
}

export async function updateProfileSettings(username: string, input: Record<string, unknown>): Promise<ApiResult<Profile>> {
  return apiPatch<Profile>(endpoints.profileSettings(username), input);
}

export async function deleteAccount(): Promise<ApiResult<{ deleted: boolean }>> {
  return apiDelete<{ deleted: boolean }>(endpoints.accountDelete);
}

export async function getCredits(username: string): Promise<ApiResult<CreditSummary>> {
  return apiGet<CreditSummary>(endpoints.profileCredits(username));
}

export async function getCreditBalance(username: string): Promise<ApiResult<{ balance: number }>> {
  return apiGet<{ balance: number }>(endpoints.profileCreditsBalance(username));
}

export async function getPaymentHistory(username: string): Promise<ApiResult<Payment[]>> {
  return apiGet<Payment[]>(endpoints.profilePayments(username));
}

export async function getSavedListings(username: string): Promise<ApiResult<{ items: { listing_id: string }[] }>> {
  return apiGet<{ items: { listing_id: string }[] }>(endpoints.profileSaved(username));
}