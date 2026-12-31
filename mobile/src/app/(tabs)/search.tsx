import { StyleSheet, View, Text, Pressable, FlatList, TextInput, Alert } from "react-native";
import { Link, useRouter } from "expo-router";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Search, SlidersHorizontal, X, Sparkles, BookmarkPlus } from "lucide-react-native";
import { useAuth } from "@clerk/expo";
import { useSearch } from "@/lib/query/hooks/use-search";
import { useCreateSavedSearch } from "@/lib/query/hooks/use-saved-searches";
import { naturalLanguageSearch, interpretedFiltersToSearchParams, search as searchListingsApi } from "@/services/search.service";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import {
  useSearchFilters,
  filtersToSearchParams,
  hasActiveFilters,
  clearFilters,
  applyFilters,
  type SearchFilters,
} from "@/lib/search/filter-store";
import type { ListingSummary, SortOption } from "@/types/search.types";
import type { SavedSearchCriteria } from "@/types/saved-search.types";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "recent", label: "Recent" },
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "relevant", label: "Most Relevant" },
  { value: "featured", label: "Featured" },
];

export default function SearchScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const insets = useSafeAreaInsets();
  const dockPadding = insets.bottom + layout.bottomNavHeight + 28;
  const appliedFilters = useSearchFilters();
  const [query, setQuery] = useState(appliedFilters.q ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(appliedFilters.q ?? "");
  const [page, setPage] = useState(1);
  const [allResults, setAllResults] = useState<ListingSummary[]>([]);
  const [nlMode, setNlMode] = useState(false);
  const [nlQuery, setNlQuery] = useState("");
  const [nlResults, setNlResults] = useState<ListingSummary[]>([]);
  const [nlLoading, setNlLoading] = useState(false);
  const [nlError, setNlError] = useState<string | null>(null);
  const createSavedSearchMutation = useCreateSavedSearch();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nlDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounce search query: update applied filters 400ms after typing stops
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(query);
      const next: SearchFilters = { ...appliedFilters, q: query || undefined };
      applyFilters(next);
      setPage(1);
      setAllResults([]);
    }, 400);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const searchParams = useMemo(
    () => ({ ...filtersToSearchParams(appliedFilters), page, pageSize: 20 }),
    [appliedFilters, page],
  );

  const { data, isLoading, isError, error, refetch } = useSearch(searchParams);

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
  }, []);

  const handleSortChange = useCallback((newSort: SortOption) => {
    applyFilters({ ...appliedFilters, sort: newSort });
    setPage(1);
    setAllResults([]);
  }, [appliedFilters]);

  const handleClearFilters = useCallback(() => {
    clearFilters();
    setQuery("");
    setPage(1);
    setAllResults([]);
  }, []);

  const results = data?.results ?? [];

  const handleLoadMore = useCallback(() => {
    if (!data?.pagination || page >= data.pagination.totalPages) return;
    setAllResults((prev) => {
      const existingIds = new Set(prev.map((r) => r.id));
      const merged = [...prev];
      for (const r of results) {
        if (!existingIds.has(r.id)) merged.push(r);
      }
      return merged;
    });
    setPage((p) => p + 1);
  }, [data, page, results]);

  const displayResults = useMemo(() => {
    if (page === 1) return results;
    // Deduplicate to prevent flash of duplicates during page transition
    const seen = new Set(allResults.map((r) => r.id));
    const merged = [...allResults];
    for (const r of results) {
      if (!seen.has(r.id)) {
        merged.push(r);
        seen.add(r.id);
      }
    }
    return merged;
  }, [page, results, allResults]);
  const activeFilters = hasActiveFilters(appliedFilters);
  const currentSort = appliedFilters.sort ?? "recent";

  const handleNlSearch = useCallback(async (text: string) => {
    setNlQuery(text);
    if (!text.trim()) {
      setNlResults([]);
      setNlError(null);
      return;
    }
    setNlLoading(true);
    setNlError(null);
    try {
      // NF-04 fix: NL search returns an interpretation, not search results.
      // Step 1: interpret the phrase → get filters.
      // Step 2: call regular search with those filters → get listings.
      const interpretation = await naturalLanguageSearch(text.trim());
      if (!interpretation.ok || !interpretation.data) {
        setNlError(interpretation.error?.message ?? "Search failed");
        setNlResults([]);
        return;
      }
      const searchParams = interpretedFiltersToSearchParams(interpretation.data.interpretedFilters);
      const searchResult = await searchListingsApi(searchParams);
      if (searchResult.ok && searchResult.data) {
        setNlResults(searchResult.data.results);
      } else {
        setNlError(searchResult.error?.message ?? "Search failed");
        setNlResults([]);
      }
    } catch (err) {
      setNlError(err instanceof Error ? err.message : "Search failed");
      setNlResults([]);
    } finally {
      setNlLoading(false);
    }
  }, []);

  const handleSaveSearch = useCallback(() => {
    if (!isSignedIn) {
      Alert.alert("Sign in required", "Please sign in to save searches.");
      return;
    }
    const name = query || appliedFilters.categoryId || "Saved search";
    const criteria: SavedSearchCriteria = {
      query: appliedFilters.q,
      category_id: appliedFilters.categoryId,
      subcategory_id: appliedFilters.subcategoryId,
      geo_entity_id: appliedFilters.countyId,
      locality: appliedFilters.locality,
      min_price: appliedFilters.minPrice,
      max_price: appliedFilters.maxPrice,
      seller_type: appliedFilters.sellerType,
      condition: appliedFilters.condition,
      attributes: appliedFilters.attributes,
      radius_km: appliedFilters.radius_km,
      origin_lat: appliedFilters.lat,
      origin_lng: appliedFilters.lng,
    };
    Alert.alert(
      "Save search",
      `Save "${name}" with current filters? You'll get notified when new listings match.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Save",
          onPress: () => {
            createSavedSearchMutation.mutate(
              { name, search_criteria: criteria },
              {
                onSuccess: () => Alert.alert("Saved", "Search saved successfully."),
                onError: (err) =>
                  Alert.alert("Error", err instanceof Error ? err.message : "Failed to save search"),
              },
            );
          },
        },
      ],
    );
  }, [isSignedIn, query, appliedFilters, createSavedSearchMutation]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.searchHeader}>
        <View style={styles.searchInputRow}>
          <Search size={20} color={colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search for produce, products, services..."
            placeholderTextColor={colors.textSecondary}
            value={query}
            onChangeText={handleSearch}
            returnKeyType="search"
          />
          {query ? (
            <Pressable onPress={() => handleSearch("")} hitSlop={12}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          style={[styles.filterButton, nlMode && styles.nlButtonActive]}
          onPress={() => setNlMode((v) => !v)}
          hitSlop={8}
        >
          <Sparkles size={18} color={nlMode ? colors.copper : colors.primary} />
        </Pressable>
        <Link href="/search-filters" asChild>
          <Pressable style={styles.filterButton}>
            <SlidersHorizontal size={18} color={activeFilters ? colors.copper : colors.primary} />
          </Pressable>
        </Link>
      </View>

      {nlMode ? (
        <View style={styles.nlSection}>
          <Text style={styles.nlLabel}>Describe what you&apos;re looking for in natural language</Text>
          <View style={styles.nlInputRow}>
            <Sparkles size={18} color={colors.copper} />
            <TextInput
              style={styles.nlInput}
              placeholder="e.g. fresh tomatoes in Nakuru under 200 KES"
              placeholderTextColor={colors.textSecondary}
              value={nlQuery}
              onChangeText={(text) => {
                setNlQuery(text);
                // L-21 fix: debounce NL search to avoid excessive API calls.
                if (nlDebounceRef.current) clearTimeout(nlDebounceRef.current);
                nlDebounceRef.current = setTimeout(() => {
                  handleNlSearch(text);
                }, 500);
              }}
              returnKeyType="search"
            />
          </View>
          {nlLoading ? (
            <LoadingState label="Interpreting your search..." />
          ) : nlError ? (
            <ErrorState title="Search failed" message={nlError} onRetry={() => handleNlSearch(nlQuery)} />
          ) : nlResults.length > 0 ? (
            <FlatList
              data={nlResults}
              removeClippedSubviews
              maxToRenderPerBatch={5}
              initialNumToRender={8}
              windowSize={15}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <ListingCard item={item} />}
              contentContainerStyle={[styles.resultsList, { paddingBottom: dockPadding }]}
            />
          ) : nlQuery ? (
            <EmptyState title="No results" message="Try rephrasing your search" />
          ) : null}
        </View>
      ) : (
        <>
          <View style={styles.sortRow}>
            <Text style={styles.sortLabel}>Sort:</Text>
            {SORT_OPTIONS.map((opt) => (
              <Pressable
                key={opt.value}
                style={[styles.sortChip, currentSort === opt.value && styles.sortChipActive]}
                onPress={() => handleSortChange(opt.value)}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    currentSort === opt.value && styles.sortChipTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {activeFilters ? (
            <View style={styles.activeFiltersRow}>
              <Text style={styles.activeFiltersText}>Filters active</Text>
              <Pressable onPress={handleClearFilters} hitSlop={8}>
                <Text style={styles.clearFiltersLink}>Clear</Text>
              </Pressable>
              {isSignedIn ? (
                <Pressable onPress={handleSaveSearch} hitSlop={8} style={styles.saveSearchBtn}>
                  <BookmarkPlus size={14} color={colors.copper} />
                  <Text style={styles.saveSearchText}>Save</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {isLoading && page === 1 ? (
            <LoadingState label="Searching..." />
          ) : isError ? (
            <ErrorState
              title="Search failed"
              message={error?.message}
              onRetry={() => refetch()}
            />
          ) : displayResults.length > 0 ? (
            <FlatList
              data={displayResults}
              removeClippedSubviews
              maxToRenderPerBatch={5}
              initialNumToRender={8}
              windowSize={15}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => <ListingCard item={item} />}
              contentContainerStyle={[styles.resultsList, { paddingBottom: dockPadding }]}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                isLoading && page > 1 ? <LoadingState /> : undefined
              }
            />
          ) : (
            <EmptyState
              title="No results found"
              message={query ? `No listings match "${query}"` : "Start typing to search"}
            />
          )}
        </>
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  searchInputRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: c.ivory,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: c.border,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.body,
    color: c.text,
    paddingVertical: 0,
  },
  filterButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  sortRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    flexWrap: "wrap",
  },
  sortLabel: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.textSecondary,
  },
  sortChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    backgroundColor: c.secondaryLight,
  },
  sortChipActive: {
    backgroundColor: c.citron,
  },
  sortChipText: {
    fontSize: typography.metadata,
    color: c.textSecondary,
    fontWeight: "500",
  },
  sortChipTextActive: {
    color: c.surface,
    fontWeight: "600",
  },
  activeFiltersRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1],
    backgroundColor: c.secondaryLight,
  },
  activeFiltersText: {
    fontSize: typography.metadata,
    color: c.secondary,
    fontWeight: "600",
  },
  clearFiltersLink: {
    fontSize: typography.metadata,
    color: c.copper,
    fontWeight: "600",
  },
  resultsList: {
    padding: spacing[4],
    gap: spacing[3],
  },
  nlButtonActive: {
    borderColor: c.copper,
    backgroundColor: c.secondaryLight,
  },
  nlSection: {
    padding: spacing[4],
    gap: spacing[3],
  },
  nlLabel: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    fontWeight: "500",
  },
  nlInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: c.surface,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderWidth: 1,
    borderColor: c.copper,
  },
  nlInput: {
    flex: 1,
    fontSize: typography.body,
    color: c.text,
    paddingVertical: 0,
  },
  saveSearchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.copper,
  },
  saveSearchText: {
    fontSize: typography.metadata,
    color: c.copper,
    fontWeight: "600",
  },
});