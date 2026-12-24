import { apiGet, apiPost, apiPatch, apiDelete, ok, fail, normaliseError, getIdempotencyKey } from "@/lib/api/api-client";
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
    return fail({
      code: "validation.failed",
      message: parsed.error.issues[0]?.message ?? "Invalid input",
      statusCode: 422,
    });
  }
  return apiPost<Listing>(endpoints.listings, parsed.data);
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
  return apiPatch<Listing>(endpoints.listing(id), parsed.data);
}

export async function deleteListing(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiDelete<{ deleted: boolean }>(endpoints.listing(id));
}

export async function getListing(id: string): Promise<ApiResult<ListingDetail>> {
  return apiGet<ListingDetail>(endpoints.listing(id));
}

export async function getListingWithRelations(id: string): Promise<ApiResult<ListingWithRelations>> {
  return apiGet<ListingWithRelations>(endpoints.listing(id));
}

export async function publishListing(id: string, input?: PublishInput): Promise<ApiResult<PublishResult>> {
  const idempotencyKey = getIdempotencyKey();
  return apiPost<PublishResult>(
    endpoints.listingPublish(id),
    { ...input, idempotencyKey },
  );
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
  return apiGet<ListingSummary[]>(endpoints.listings, parsed.data as Record<string, unknown>);
}