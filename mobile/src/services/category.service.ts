import { apiGet } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { Category, CategoryWithAttributes, CategoryTreeNode } from "@/types/category.types";

export async function getCategories(): Promise<ApiResult<Category[]>> {
  return apiGet<Category[]>(endpoints.categories);
}

export async function getCategoryBySlug(slug: string): Promise<ApiResult<CategoryWithAttributes>> {
  return apiGet<CategoryWithAttributes>(`${endpoints.categories}/${slug}`);
}

export async function getCategoryTree(): Promise<ApiResult<CategoryTreeNode[]>> {
  return apiGet<CategoryTreeNode[]>(`${endpoints.categories}/tree`);
}