import { apiGet, apiPost, apiPatch, apiDelete, fail, normaliseError } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type {
  SavedSearch,
  CreateSavedSearchInput,
  UpdateSavedSearchInput,
} from "@/types/saved-search.types";

export async function getSavedSearches(): Promise<ApiResult<SavedSearch[]>> {
  try {
    return await apiGet<SavedSearch[]>(endpoints.savedSearches);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function createSavedSearch(
  input: CreateSavedSearchInput,
): Promise<ApiResult<SavedSearch>> {
  try {
    return await apiPost<SavedSearch>(endpoints.savedSearches, {
      name: input.name,
      search_criteria: input.search_criteria,
      preferences: input.preferences ?? {},
      alert_frequency: input.alert_frequency ?? "instant",
    });
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function updateSavedSearch(
  id: string,
  input: UpdateSavedSearchInput,
): Promise<ApiResult<SavedSearch>> {
  try {
    return await apiPatch<SavedSearch>(endpoints.savedSearch(id), input);
  } catch (error) {
    return fail(normaliseError(error));
  }
}

export async function deleteSavedSearch(id: string): Promise<ApiResult<{ deleted?: boolean }>> {
  try {
    return await apiDelete<{ deleted?: boolean }>(endpoints.savedSearch(id));
  } catch (error) {
    return fail(normaliseError(error));
  }
}