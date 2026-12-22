import { StyleSheet, View, Text, Pressable, FlatList, TextInput } from "react-native";
import { Link, useRouter } from "expo-router";
import { useState, useCallback } from "react";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { Search, SlidersHorizontal, X } from "lucide-react-native";
import { useSearch } from "@/lib/query/hooks/use-search";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { SearchParamsInput } from "@/schemas/search.schema";
import type { SortOption } from "@/types/search.types";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "recent", label: "Recent" },
  { value: "price_low", label: "Price: Low to High" },
  { value: "price_high", label: "Price: High to Low" },
  { value: "relevant", label: "Most Relevant" },
  { value: "featured", label: "Featured" },
];

export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortOption>("recent");
  const [page, setPage] = useState(1);
  const [allResults, setAllResults] = useState<ReturnType<typeof Array.from>>([]);

  const searchParams: SearchParamsInput = {
    q: query || undefined,
    sort,
    page,
    pageSize: 20,
  };

  const { data, isLoading, isError, error, refetch } = useSearch(searchParams);

  const handleSearch = useCallback((text: string) => {
    setQuery(text);
    setPage(1);
    setAllResults([]);
  }, []);

  const handleSortChange = useCallback((newSort: SortOption) => {
    setSort(newSort);
    setPage(1);
    setAllResults([]);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (data?.pagination && page < data.pagination.totalPages) {
      setPage((p) => p + 1);
    }
  }, [data, page]);

  const results = data?.results ?? [];
  const displayResults = page === 1 ? results : [...allResults, ...results];

  return (
    <View style={styles.container}>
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
            <Pressable onPress={() => handleSearch("")}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
        <Link href="/search-filters" asChild>
          <Pressable style={styles.filterButton}>
            <SlidersHorizontal size={18} color={colors.primary} />
          </Pressable>
        </Link>
      </View>

      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>Sort:</Text>
        {SORT_OPTIONS.map((opt) => (
          <Pressable
            key={opt.value}
            style={[styles.sortChip, sort === opt.value && styles.sortChipActive]}
            onPress={() => handleSortChange(opt.value)}
          >
            <Text
              style={[
                styles.sortChipText,
                sort === opt.value && styles.sortChipTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        ))}
      </View>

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
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ListingCard item={item} />}
          contentContainerStyle={styles.resultsList}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isLoading && page > 1 ? <LoadingState /> : null
          }
        />
      ) : (
        <EmptyState
          title="No results found"
          message={query ? `No listings match "${query}"` : "Start typing to search"}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  searchHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  searchInputRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.ivory,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.body,
    color: colors.text,
    paddingVertical: 0,
  },
  filterButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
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
    color: colors.textSecondary,
  },
  sortChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    backgroundColor: colors.secondaryLight,
  },
  sortChipActive: {
    backgroundColor: colors.primary,
  },
  sortChipText: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  sortChipTextActive: {
    color: colors.surface,
    fontWeight: "600",
  },
  resultsList: {
    padding: spacing[4],
    gap: spacing[3],
  },
});