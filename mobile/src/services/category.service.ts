import { apiGet, getApiClient, ok, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Category, CategoryWithAttributes, CategoryTreeNode } from "@/types/category.types";

/**
 * The web `/api/categories` route returns `{ categories: Category[] }`
 * rather than the standard `{ data: Category[] }` envelope. Extract the
 * `categories` field so the mobile client gets a clean array.
 */
export async function getCategories(): Promise<ApiResult<Category[]>> {
  try {
    const response = await getApiClient().get(endpoints.categories);
    const body = response.data as { categories?: Category[] };
    if (body?.categories) {
      return ok(body.categories);
    }
    return fail({
      code: "not_found",
      message: "Categories not found",
      statusCode: 404,
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function getCategoryBySlug(slug: string): Promise<ApiResult<CategoryWithAttributes>> {
  return apiGet<CategoryWithAttributes>(`${endpoints.categories}/${slug}`);
}

export async function getCategoryTree(): Promise<ApiResult<CategoryTreeNode[]>> {
  return apiGet<CategoryTreeNode[]>(`${endpoints.categories}/tree`);
}