import { apiGet, apiPost, fail } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { SearchResult, ListingSummary } from "@/types/search.types";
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

/** V4+P3: web expects POST with {phrase} body, not GET with ?q= */
export async function naturalLanguageSearch(query: string): Promise<ApiResult<SearchResult>> {
  if (!query || query.trim().length === 0) {
    return fail({
      code: "validation.failed",
      message: "Query is required",
      statusCode: 422,
    });
  }
  return apiPost<SearchResult>(endpoints.searchNaturalLanguage, { phrase: query });
}

export async function searchByCategory(slug: string, page = 1, pageSize = 20): Promise<ApiResult<SearchResult>> {
  return apiGet<SearchResult>(endpoints.search, { category: slug, page, pageSize });
}