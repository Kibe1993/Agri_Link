import { StyleSheet, View, Text, Pressable, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link } from "expo-router";
import { useState, useCallback } from "react";
import { spacing, typography, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft } from "lucide-react-native";
import { useSearch } from "@/lib/query/hooks/use-search";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { ListingSummary } from "@/types/search.types";

export default function ProductsScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(1);
  const [allResults, setAllResults] = useState<ListingSummary[]>([]);

  const { data, isLoading, isError, error, refetch } = useSearch({
    listingType: "products",
    page,
    pageSize: 20,
    sort: "recent",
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

  const displayResults = page === 1 ? results : [...allResults, ...results];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Link href="/(tabs)" asChild>
          <Pressable style={styles.backButton} hitSlop={12}>
            <ArrowLeft size={20} color={colors.primary} />
          </Pressable>
        </Link>
        <Text style={styles.title}>Products</Text>
      </View>
      <Text style={styles.description}>
        Farm equipment, inputs, tools, seeds, fertilisers, feeds, and machinery for your agricultural operations.
      </Text>

      {isLoading && page === 1 ? (
        <LoadingState label="Loading products..." />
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
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing[4] }]}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isLoading && page > 1 ? <LoadingState /> : undefined
          }
        />
      ) : (
        <EmptyState
          title="No products yet"
          message="No active product listings. Check back soon."
        />
      )}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.citron,
  },
  description: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    fontSize: 14,
    color: c.textSecondary,
  },
  list: { padding: spacing[4], gap: spacing[3] },
});