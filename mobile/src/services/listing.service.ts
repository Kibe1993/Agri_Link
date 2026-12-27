import { apiGet, apiPost, apiPatch, apiDelete, ok, fail, normaliseError, getIdempotencyKey, getApiClient } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Listing, ListingWithRelations, PublishInput, PublishResult } from "@/types/listing.types";
import type { SearchResult, ListingSummary, ListingDetail } from "@/types/search.types";
import { createDraftSchema, updateListingSchema } from "@/schemas/listing.schema";
import type { CreateDraftInput, UpdateListingInput } from "@/schemas/listing.schema";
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
  console.log("[createDraft] Payload being sent to API:", JSON.stringify(parsed.data, null, 2));
  try {
    const response = await getApiClient().post(endpoints.listings, parsed.data);
    const body = response.data as { listing?: Listing };
    if (body.listing) return ok(body.listing);
    return fail({ code: "parse_failed", message: "Unexpected response from create", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

/** L-14: Route through /api/posts/create for commercial classification + pricing */
export type CreatePostResult = {
  listing: Listing;
  classification: unknown;
  pricingPreview: { tokenRate: number; currency: string; bracket: unknown } | null;
  paymentRequired: boolean;
  paymentOptions: { creditsAvailable: number; subscriptionActive: boolean };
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
    const response = await getApiClient().post(endpoints.postsCreate, {
      activity: input.activity,
      ...parsed.data,
    });
    const body = response.data as CreatePostResult;
    if (body.listing) return ok(body);
    return fail({ code: "parse_failed", message: "Unexpected response from posts/create", statusCode: 500 });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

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
  const idempotencyKey = getIdempotencyKey();
  return apiPost<PublishResult>(
    endpoints.listingPublish(id),
    { ...input, idempotencyKey },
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

export async function getUserListings(params: SearchParamsInput): Promise<ApiResult<ListingSummary[]>> {
  const parsed = searchParamsSchema.safeParse(params);
  if (!parsed.success) {
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid params",
      statusCode: 422,
    });
  }
  return apiGet<ListingSummary[]>(endpoints.profileMeListings, parsed.data as Record<string, unknown>);
}