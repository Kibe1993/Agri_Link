import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getSavedSearches,
  createSavedSearch,
  updateSavedSearch,
  deleteSavedSearch,
} from "@/services/saved-search.service";
import type {
  CreateSavedSearchInput,
  UpdateSavedSearchInput,
} from "@/types/saved-search.types";

const SAVED_SEARCHES_KEY = ["saved-searches"] as const;

export function useSavedSearches(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: SAVED_SEARCHES_KEY,
    queryFn: async () => {
      const result = await getSavedSearches();
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to load saved searches");
      }
      return result.data;
    },
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
  });
}

export function useCreateSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateSavedSearchInput) => {
      const result = await createSavedSearch(input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to create saved search");
      }
      return result.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SAVED_SEARCHES_KEY });
    },
  });
}

export function useUpdateSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: string; input: UpdateSavedSearchInput }) => {
      const result = await updateSavedSearch(vars.id, vars.input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to update saved search");
      }
      return result.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SAVED_SEARCHES_KEY });
    },
  });
}

export function useDeleteSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const result = await deleteSavedSearch(id);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to delete saved search");
      }
      return result.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SAVED_SEARCHES_KEY });
    },
  });
}