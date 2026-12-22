import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/query-keys";
import { getCategories, getCategoryBySlug, getCategoryTree } from "@/services/category.service";

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => {
      const result = await getCategories();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load categories");
      }
      return result.data;
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function useCategoryBySlug(slug: string | null) {
  return useQuery({
    queryKey: [...queryKeys.categories, slug] as const,
    queryFn: async () => {
      if (!slug) throw new Error("Slug required");
      const result = await getCategoryBySlug(slug);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load category");
      }
      return result.data;
    },
    enabled: !!slug,
  });
}

export function useCategoryTree() {
  return useQuery({
    queryKey: [...queryKeys.categories, "tree"] as const,
    queryFn: async () => {
      const result = await getCategoryTree();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load category tree");
      }
      return result.data;
    },
    staleTime: 1000 * 60 * 10,
  });
}