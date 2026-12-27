import { apiGet, apiPatch, apiPost, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Profile } from "@/types/auth.types";
import type { ProfileOverview, ProfileRouteResult } from "@/types/unified-profile.types";
import type { CreditSummary } from "@/types/credit.types";
import type { CreditTransaction } from "@/types/credit.types";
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
  try {
    const response = await getApiClient().get(`${endpoints.profile(username)}/overview`);
    const body = response.data as { overview?: ProfileOverview };
    if (body.overview) {
      return ok(body.overview);
    }
    return fail({ code: "not_found", message: "Profile overview not found", statusCode: 404 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function getPublicProfile(username: string): Promise<ApiResult<ProfileRouteResult>> {
  try {
    const response = await getApiClient().get(`${endpoints.profile(username)}/public`);
    const body = response.data as { profile?: ProfileRouteResult };
    if (body.profile) {
      return ok(body.profile);
    }
    return fail({ code: "not_found", message: "Profile not found", statusCode: 404 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function updateProfile(username: string, input: Partial<Profile>): Promise<ApiResult<Profile>> {
  return apiPatch<Profile>(endpoints.profile(username), input);
}

/** S12: web returns {profile}, unwrap to bare Profile */
export async function updateProfileSettings(username: string, input: Record<string, unknown>): Promise<ApiResult<Profile>> {
  try {
    const response = await getApiClient().patch(endpoints.profileSettings(username), input);
    const body = response.data as { profile?: Profile };
    if (body.profile) {
      return ok(body.profile);
    }
    return fail({
      code: "update_failed",
      message: "Failed to update settings",
      statusCode: 500,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** V5+P2: web expects POST with {confirm: "DELETE"}, not DELETE with no body */
export async function deleteAccount(): Promise<ApiResult<{ deleted: boolean }>> {
  try {
    const response = await getApiClient().post(endpoints.accountDelete, { confirm: "DELETE" });
    const body = response.data as { success?: boolean };
    return ok({ deleted: body.success ?? true });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** MU-3: Upload profile image via POST /api/profile/image/upload (FormData). */
export async function uploadProfileImage(
  fileUri: string,
  filename: string,
  mimeType: string,
): Promise<ApiResult<{ profileImageUrl: string }>> {
  try {
    const formData = new FormData();
    formData.append("file", {
      uri: fileUri,
      name: filename,
      type: mimeType,
    } as unknown as Blob);

    const response = await getApiClient().post(endpoints.profileImageUpload, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    const body = response.data as { profileImageUrl?: string };
    if (body.profileImageUrl) {
      return ok({ profileImageUrl: body.profileImageUrl });
    }
    return fail({
      code: "upload_failed",
      message: "Failed to upload profile image",
      statusCode: 500,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S10: web returns {credits, transactions}, unwrap to CreditSummary with transactions */
export async function getCredits(username: string): Promise<ApiResult<CreditSummary>> {
  try {
    const response = await getApiClient().get(endpoints.profileCredits(username));
    const body = response.data as { credits?: CreditSummary; transactions?: CreditTransaction[] };
    if (body.credits) {
      return ok({ ...body.credits, transactions: body.transactions ?? [] });
    }
    return fail({
      code: "not_found",
      message: "Credits not found",
      statusCode: 404,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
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

/** S9: web returns {payments: [...]}, unwrap to bare Payment[] */
export async function getPaymentHistory(username: string): Promise<ApiResult<Payment[]>> {
  try {
    const response = await getApiClient().get(endpoints.profilePayments(username));
    const body = response.data as { payments?: Payment[] };
    return ok(body.payments ?? []);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** S11: web returns {listings, sellers}, map to {items: [{listing_id, title, ...}]} */
export type SavedListingItem = {
  listing_id: string;
  title: string | null;
  slug: string | null;
  price: number | null;
  primary_image_url: string | null;
};

export async function getSavedListings(username: string): Promise<ApiResult<{ items: SavedListingItem[] }>> {
  try {
    const response = await getApiClient().get(endpoints.profileSaved(username));
    const body = response.data as { listings?: { id?: string; listing_id?: string; listing?: { id?: string; title?: string; slug?: string; price?: number; profile_image_url?: string | null } }[] };
    const listings = body.listings ?? [];
    return ok({
      items: listings.map((l) => ({
        listing_id: l.listing_id ?? l.id ?? "",
        title: l.listing?.title ?? null,
        slug: l.listing?.slug ?? null,
        price: l.listing?.price ?? null,
        primary_image_url: l.listing?.profile_image_url ?? null,
      })),
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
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