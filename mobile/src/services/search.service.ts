import { apiGet, apiPost, fail } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { SearchResult, ListingSummary } from "@/types/search.types";
import type { NLInterpretationResult } from "@/types/nl-search.types";
import { searchParamsSchema } from "@/schemas/search.schema";
import type { SearchParamsInput } from "@/schemas/search.schema";

export async function search(params: SearchParamsInput): Promise<ApiResult<SearchResult>> {
  const parsed = searchParamsSchema.safeParse(params);
  if (!parsed.success) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: parsed.error.issues[0]?.message ?? "Invalid search params",
        statusCode: 422,
      },
    };
  }
  return apiGet<SearchResult>(endpoints.search, parsed.data as Record<string, unknown>);
}

/**
 * NF-04 fix: The NL search API returns an NLInterpretationResult (interpreted
 * filters, confidence, ambiguities), NOT a SearchResult with listings.
 * The caller must use the interpreted filters to call the regular search
 * endpoint to get actual listings.
 */
export async function naturalLanguageSearch(query: string): Promise<ApiResult<NLInterpretationResult>> {
  if (!query || query.trim().length === 0) {
    return fail({
      code: "validation.failed",
      message: "Query is required",
      statusCode: 422,
    });
  }
  return apiPost<NLInterpretationResult>(endpoints.searchNaturalLanguage, { phrase: query });
}

/**
 * Map interpreted NL filters to search params for the regular search endpoint.
 */
export function interpretedFiltersToSearchParams(
  filters: NLInterpretationResult["interpretedFilters"],
): SearchParamsInput {
  const params: SearchParamsInput = {
    page: 1,
    pageSize: 20,
    sort: "relevant",
  };
  if (filters.category) params.category = filters.category;
  if (filters.subcategory) params.subcategory = filters.subcategory;
  if (filters.geo_entity_id) params.county = filters.geo_entity_id;
  if (filters.price_min != null) params.minPrice = filters.price_min;
  if (filters.price_max != null) params.maxPrice = filters.price_max;
  return params;
}

export async function searchByCategory(slug: string, page = 1, pageSize = 20): Promise<ApiResult<SearchResult>> {
  return apiGet<SearchResult>(endpoints.search, { category: slug, page, pageSize });
}