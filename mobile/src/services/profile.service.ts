import { apiGet, apiPatch, apiDelete, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Profile } from "@/types/auth.types";
import type { ProfileOverview, ProfileRouteResult } from "@/types/unified-profile.types";
import type { CreditSummary } from "@/types/credit.types";
import type { Payment } from "@/types/payment.types";

/**
 * GET /api/profile/me — returns the authenticated user's own profile,
 * resolved by Clerk user ID.  No username required.  Works for users
 * who have not yet set a Clerk username (e.g. admin accounts).
 *
 * Response shape: { profile: ProfileOverview, viewMode: "owner" }
 */
export async function getMyProfile(): Promise<ApiResult<Profile>> {
  try {
    const response = await getApiClient().get(endpoints.profileMe);
    const body = response.data as { profile?: Profile };
    if (body?.profile) {
      return ok(body.profile);
    }
    return fail({
      code: "not_found",
      message: "Profile not found",
      statusCode: 404,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/**
 * GET /api/profile/me/credits/balance — returns the authenticated
 * user's credit balance by Clerk user ID.
 *
 * Response shape: { totalRemaining: number }
 */
export async function getMyCreditBalance(): Promise<ApiResult<{ balance: number }>> {
  try {
    const response = await getApiClient().get(endpoints.profileMeCreditsBalance);
    const body = response.data as { totalRemaining?: number };
    return ok({ balance: body?.totalRemaining ?? 0 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/**
 * The web `/api/profile/[username]` route returns a composite object
 * `{ profile, isOwner, viewMode }` rather than the standard `{ ok, data }`
 * envelope. Extract the `profile` field so the mobile client gets a clean
 * `Profile` object.
 */
export async function getProfile(username: string): Promise<ApiResult<Profile>> {
  try {
    const response = await getApiClient().get(endpoints.profile(username));
    const body = response.data as { profile?: Profile };
    if (body?.profile) {
      return ok(body.profile);
    }
    return fail({
      code: "not_found",
      message: "Profile not found",
      statusCode: 404,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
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
  try {
    const response = await getApiClient().get(endpoints.profileCreditsBalance(username));
    const body = response.data as { totalRemaining?: number };
    return ok({ balance: body?.totalRemaining ?? 0 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function getPaymentHistory(username: string): Promise<ApiResult<Payment[]>> {
  return apiGet<Payment[]>(endpoints.profilePayments(username));
}

export async function getSavedListings(username: string): Promise<ApiResult<{ items: { listing_id: string }[] }>> {
  return apiGet<{ items: { listing_id: string }[] }>(endpoints.profileSaved(username));
}
/**
 * PATCH /api/profile/me — updates the authenticated user's own profile,
 * resolved by Clerk user ID.  No username required.
 *
 * Response shape: { profile: Profile }
 */
export async function updateMyProfile(input: Partial<Profile>): Promise<ApiResult<Profile>> {
  try {
    const response = await getApiClient().patch(endpoints.profileMe, input);
    const body = response.data as { profile?: Profile };
    if (body?.profile) {
      return ok(body.profile);
    }
    return fail({
      code: "update_failed",
      message: "Failed to update profile",
      statusCode: 500,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}