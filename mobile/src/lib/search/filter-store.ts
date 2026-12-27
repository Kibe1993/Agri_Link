import { useSyncExternalStore } from "react";
import type { SearchParamsInput } from "@/schemas/search.schema";
import type { SortOption } from "@/types/search.types";

export type SearchFilters = {
  q?: string;
  listingType?: "produce" | "products";
  categoryId?: string;
  subcategoryId?: string;
  countyId?: string;
  locality?: string;
  minPrice?: number;
  maxPrice?: number;
  sellerType?: "individual" | "business" | "service_provider";
  condition?: "new" | "used" | "refurbished" | "not_applicable";
  sort?: SortOption;
  radius_km?: number;
  lat?: number;
  lng?: number;
  attributes?: Record<string, unknown>;
};

const EMPTY_FILTERS: SearchFilters = {};

let currentFilters: SearchFilters = EMPTY_FILTERS;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

export function setFilters(next: SearchFilters) {
  currentFilters = next;
  emit();
}

export function applyFilters(filters: SearchFilters) {
  currentFilters = { ...filters };
  emit();
}

export function clearFilters() {
  currentFilters = EMPTY_FILTERS;
  emit();
}

export function getFilters(): SearchFilters {
  return currentFilters;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSearchFilters(): SearchFilters {
  return useSyncExternalStore(subscribe, getFilters, getFilters);
}

export function filtersToSearchParams(filters: SearchFilters): SearchParamsInput {
  const params: SearchParamsInput = {
    page: 1,
    pageSize: 20,
  };
  if (filters.q && filters.q.trim().length > 0) params.q = filters.q.trim();
  if (filters.listingType) params.listingType = filters.listingType;
  if (filters.categoryId) params.category = filters.categoryId;
  if (filters.subcategoryId) params.subcategory = filters.subcategoryId;
  if (filters.countyId) params.county = filters.countyId;
  if (filters.locality) params.locality = filters.locality;
  if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) params.minPrice = filters.minPrice;
  if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) params.maxPrice = filters.maxPrice;
  if (filters.sellerType) params.sellerType = filters.sellerType;
  if (filters.condition) params.condition = filters.condition;
  if (filters.sort) params.sort = filters.sort;
  // Only send radius if we have coordinates — schema requires lat+lng with radius_km
  if (filters.radius_km !== undefined && filters.lat !== undefined && filters.lng !== undefined) {
    params.radius_km = filters.radius_km;
    params.lat = filters.lat;
    params.lng = filters.lng;
  }
  if (filters.attributes && Object.keys(filters.attributes).length > 0) {
    params.attributes = filters.attributes;
  }
  return params;
}

export function hasActiveFilters(filters: SearchFilters): boolean {
  return (
    (filters.q !== undefined && filters.q.trim().length > 0) ||
    filters.listingType !== undefined ||
    filters.categoryId !== undefined ||
    filters.subcategoryId !== undefined ||
    filters.countyId !== undefined ||
    filters.locality !== undefined ||
    filters.minPrice !== undefined ||
    filters.maxPrice !== undefined ||
    filters.sellerType !== undefined ||
    filters.condition !== undefined ||
    filters.radius_km !== undefined ||
    (filters.attributes !== undefined && Object.keys(filters.attributes).length > 0)
  );
}