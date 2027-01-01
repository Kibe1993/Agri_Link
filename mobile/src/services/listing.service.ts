import { apiGet, apiPost, apiPatch, apiDelete, ok, fail, normaliseError, getApiClient } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Listing, ListingWithRelations, PublishInput, PublishResult, MyListingSummary } from "@/types/listing.types";
import type { SearchResult, ListingDetail } from "@/types/search.types";
import { createDraftSchema, updateListingSchema, myListingsParamsSchema } from "@/schemas/listing.schema";
import type { CreateDraftInput, UpdateListingInput, MyListingsParams } from "@/schemas/listing.schema";
import type { SearchParamsInput } from "@/schemas/search.schema";
import { searchParamsSchema } from "@/schemas/search.schema";

export async function createDraft(input: CreateDraftInput): Promise<ApiResult<Listing>> {
  const parsed = createDraftSchema.safeParse(input);
  if (!parsed.success) {
    console.warn("[createDraft] Local validation failed:", parsed.error.issues);
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid input",
      statusCode: 422,
    });
  }
  // NF-14 fix: removed debug console.log that logged full listing payload in production.
  try {
    const response = await getApiClient().post(endpoints.listings, parsed.data);
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response from create", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** L-14/T4.6: Converged to POST /api/listings with canonical schema. */
export type CreatePostResult = {
  listing: Listing;
  classification: unknown;
  pricingPreview: { tokenRate: number; creditCost: number; currency: string; bracket: unknown } | null;
  paymentRequired: boolean;
  paymentOptions: { creditsAvailable: number; creditCost: number; subscriptionActive: boolean };
};

export async function createPost(
  input: CreateDraftInput & { activity: string },
): Promise<ApiResult<CreatePostResult>> {
  const parsed = createDraftSchema.safeParse(input);
  if (!parsed.success) {
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid input",
      statusCode: 422,
    });
  }
  try {
    // T4.6: POST /api/listings (canonical route with enrichment).
    // activity is in the canonical schema (parsed.data), no manual spread needed.
    const response = await getApiClient().post(endpoints.listings, parsed.data);
    const body = response.data as CreatePostResult;
    if (body.listing) return ok(body);
    return fail({ code: "parse_failed", message: "Unexpected response from listings create", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** Alias for backward-compat — prefer `createPost` or `createListing` interchangeably. */
export const createListing = createPost;

export async function updateListing(id: string, input: UpdateListingInput): Promise<ApiResult<Listing>> {
  const parsed = updateListingSchema.safeParse(input);
  if (!parsed.success) {
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid input",
      statusCode: 422,
    });
  }
  try {
    const response = await getApiClient().patch(endpoints.listing(id), parsed.data);
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response from update", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function deleteListing(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiDelete<{ deleted: boolean }>(endpoints.listing(id));
}

export async function getListing(id: string): Promise<ApiResult<ListingDetail>> {
  try {
    const response = await getApiClient().get(endpoints.listing(id));
    const body = response.data as { listing?: ListingDetail };
    if (body.listing) {
      return ok(body.listing);
    }
    return fail({
      code: "parse_failed",
      message: "Unexpected response shape from listing endpoint",
      statusCode: 500,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function getListingWithRelations(id: string): Promise<ApiResult<ListingWithRelations>> {
  try {
    const response = await getApiClient().get(endpoints.listing(id));
    const body = response.data as { listing?: ListingWithRelations };
    if (body.listing) {
      return ok(body.listing);
    }
    return fail({
      code: "parse_failed",
      message: "Unexpected response shape from listing endpoint",
      statusCode: 500,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function publishListing(id: string, input?: PublishInput): Promise<ApiResult<PublishResult>> {
  return apiPost<PublishResult>(
    endpoints.listingPublish(id),
    { useSubscription: false, ...input },
  );
}

export async function renewListing(id: string): Promise<ApiResult<Listing>> {
  try {
    const response = await getApiClient().post(endpoints.listingRenew(id));
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function pauseListing(id: string): Promise<ApiResult<Listing>> {
  try {
    const response = await getApiClient().post(endpoints.listingPause(id));
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function markListingSold(id: string): Promise<ApiResult<Listing>> {
  try {
    const response = await getApiClient().post(endpoints.listingMarkSold(id));
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function reactivateListing(id: string): Promise<ApiResult<Listing>> {
  try {
    const response = await getApiClient().post(endpoints.listingReactivate(id));
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function searchListings(params: SearchParamsInput): Promise<ApiResult<SearchResult>> {
  const parsed = searchParamsSchema.safeParse(params);
  if (!parsed.success) {
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid search params",
      statusCode: 422,
    });
  }
  return apiGet<SearchResult>(endpoints.search, parsed.data as Record<string, unknown>);
}

/**
 * Fetches the authenticated user's own listings from the authoritative web API
 * `GET /api/profile/me/listings`.
 *
 * Contract:
 * - 200 → bare `MyListingSummary[]` (empty array is valid; not wrapped in
 *   `{ posts: [...] }` or `{ data: [...] }`).
 * - 401 → `error.statusCode === 401`, `error.code === "http.401"` (preserved
 *   end-to-end by `normaliseError`; not coerced to a generic 500).
 * - 5xx / network → retryable error (`isRetryableError` excludes 401 so no
 *   infinite loop; `onUnauthorized` fires once on 401).
 *
 * Params are optional; both fields absent → no filter → all of the user's own
 * non-deleted listings are returned, ordered by `created_at` descending
 * (backend default). The caller MUST defensively guard `Array.isArray(result.data)`
 * because `apiGet<T>` cannot enforce array-ness through its generic unwrap.
 *
 * Single source of truth for the My Listings fetch (spec §4.4.1, §5.1.1.6) —
 * screens must not re-implement this call inline.
 */
export async function getUserListings(
  params?: MyListingsParams,
): Promise<ApiResult<MyListingSummary[]>> {
  const parsed = myListingsParamsSchema.safeParse(params ?? {});
  if (!parsed.success) {
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid params",
      statusCode: 422,
    });
  }
  return apiGet<MyListingSummary[]>(
    endpoints.profileMeListings,
    parsed.data as Record<string, unknown>,
  );
}
/**
 * Unwrap the result of `getUserListings` into a bare `MyListingSummary[]`,
 * throwing on every failure path (non-ok, null data, non-array data).
 *
 * Per spec §5.2.1/§5.2.3: the empty state is reachable ONLY from a length-zero
 * array. Every failure path (401, 5xx, network, null, non-array) must throw so
 * the consuming `useQuery` enters `isError` and the screen renders `ErrorState`,
 * never `EmptyState`. Extracted as a pure function so the guard is unit-testable
 * without rendering the screen component.
 */
export function unwrapMyListingsResult(
  result: ApiResult<MyListingSummary[]>,
): MyListingSummary[] {
  if (!result.ok || result.data === null || !Array.isArray(result.data)) {
    throw new Error(result.error?.message ?? "Failed to load listings");
  }
  return result.data;
}