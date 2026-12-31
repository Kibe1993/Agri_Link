import { StyleSheet, View, Text, Pressable, FlatList, RefreshControl } from "react-native";
import { useState, useCallback, useMemo, useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { spacing, typography, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { useSearch } from "@/lib/query/hooks/use-search";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import {
  useSearchFilters,
  filtersToSearchParams,
  hasActiveFilters,
  clearFilters,
} from "@/lib/search/filter-store";
import type { ListingSummary, SortOption } from "@/types/search.types";

const SORT_OPTIONS = [
  { value: "recent", label: "Recent" },
  { value: "price_low", label: "Price ↑" },
  { value: "price_high", label: "Price ↓" },
  { value: "relevant", label: "Relevant" },
  { value: "featured", label: "Featured" },
] as const;

export default function MarketplaceScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const dockPadding = insets.bottom + layout.bottomNavHeight + 28;
  const [page, setPage] = useState(1);
  const [allResults, setAllResults] = useState<ListingSummary[]>([]);
  const [sort, setSort] = useState<SortOption>("recent");

  const appliedFilters = useSearchFilters();
  const filterParams = useMemo(
    () => filtersToSearchParams(appliedFilters),
    [appliedFilters],
  );
  const filtersActive = hasActiveFilters(appliedFilters);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
    setAllResults([]);
  }, [appliedFilters]);

  const { data, isLoading, isError, error, refetch, isFetching } = useSearch({
    ...filterParams,
    page,
    pageSize: 20,
    sort,
  });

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

  const handleSortChange = useCallback(
    (newSort: typeof sort) => {
      setSort(newSort);
      setPage(1);
      setAllResults([]);
    },
    [],
  );

  const handleClearFilters = useCallback(() => {
    clearFilters();
    setPage(1);
    setAllResults([]);
  }, []);

  const displayResults = useMemo(() => {
    if (page === 1) return results;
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

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Marketplace</Text>
        <Text style={styles.subtitle}>All listings</Text>
      </View>

      <View style={styles.sortRow}>
        {SORT_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            style={[styles.sortChip, sort === opt.value && styles.sortChipActive]}
            onPress={() => handleSortChange(opt.value)}
          >
            <Text
              style={[styles.sortText, sort === opt.value && styles.sortTextActive]}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
        <Link href="/search-filters" asChild>
          <Pressable style={[styles.sortChip, styles.filterBtn, filtersActive && styles.filterBtnActive]}>
            <Text style={[styles.sortText, filtersActive && styles.sortTextActive]}>
              Filters{filtersActive ? " •" : ""}
            </Text>
          </Pressable>
        </Link>
      </View>

      {filtersActive ? (
        <View style={styles.activeFilterBar}>
          <Text style={styles.activeFilterText}>Filters active</Text>
          <Pressable onPress={handleClearFilters} hitSlop={8}>
            <Text style={styles.clearFilterText}>Clear</Text>
          </Pressable>
        </View>
      ) : null}

      {isLoading && page === 1 ? (
        <LoadingState label="Loading listings..." />
      ) : isError ? (
        <ErrorState
          title="Failed to load listings"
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
          contentContainerStyle={[styles.list, { paddingBottom: dockPadding }]}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isLoading && page > 1 ? <LoadingState /> : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={isFetching}
              onRefresh={() => { void refetch(); }}
              colors={[colors.citron]}
              tintColor={colors.citron}
            />
          }
        />
      ) : filtersActive ? (
        <EmptyState
          title="No listings match your filters"
          message="Try adjusting or clearing your filters to see more results."
        />
      ) : (
        <EmptyState
          title="No listings yet"
          message="Be the first to post a listing on Agrilink"
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  title: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.citron,
  },
  subtitle: {
    fontSize: 14,
    color: c.textSecondary,
    marginTop: spacing[1],
  },
  sortRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  sortChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: 20,
    backgroundColor: c.neutralBg,
  },
  sortChipActive: {
    backgroundColor: c.citron,
  },
  sortText: {
    fontSize: 13,
    fontWeight: "500",
    color: c.textSecondary,
  },
  sortTextActive: {
    color: c.surface,
    fontWeight: "600",
  },
  filterBtn: {
    borderWidth: 1,
    borderColor: c.border,
  },
  filterBtnActive: {
    backgroundColor: c.citron,
    borderColor: c.citron,
  },
  activeFilterBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: c.secondaryLight,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  activeFilterText: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    fontWeight: "500",
  },
  clearFilterText: {
    fontSize: typography.bodySm,
    color: c.copper,
    fontWeight: "600",
  },
  list: { padding: spacing[4], gap: spacing[3] },
});