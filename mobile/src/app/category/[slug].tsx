import { StyleSheet, View, Text, Pressable, FlatList } from "react-native";
import { useLocalSearchParams, Link } from "expo-router";
import { useState, useCallback, useMemo } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft, SlidersHorizontal } from "lucide-react-native";
import { useSearch } from "@/lib/query/hooks/use-search";
import { useCategoryBySlug } from "@/lib/query/hooks/use-categories";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { ListingSummary } from "@/types/search.types";

export default function CategoryScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(1);
  const [allResults, setAllResults] = useState<ListingSummary[]>([]);

  const { data: category, isLoading: categoryLoading } = useCategoryBySlug(slug ?? null);

  const searchParams = useMemo(
    () => ({
      category: category?.id,
      page,
      pageSize: 20,
      sort: "recent" as const,
    }),
    [category?.id, page],
  );

  const { data, isLoading, isError, error, refetch } = useSearch(searchParams);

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

  if (categoryLoading) {
    return (
      <View style={styles.container}>
        <LoadingState label="Loading category..." />
      </View>
    );
  }

  if (!category) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Link href="/(tabs)" asChild>
            <Pressable style={styles.backButton} hitSlop={12}>
              <ArrowLeft size={20} color={colors.primary} />
            </Pressable>
          </Link>
        </View>
        <EmptyState title="Category not found" message={`"${slug}" does not exist`} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Link href="/(tabs)" asChild>
          <Pressable style={styles.backButton} hitSlop={12}>
            <ArrowLeft size={20} color={colors.primary} />
          </Pressable>
        </Link>
        <Text style={styles.title} numberOfLines={1}>{category.name}</Text>
        <Link href="/search-filters" asChild>
          <Pressable style={styles.backButton} hitSlop={12}>
            <SlidersHorizontal size={18} color={colors.primary} />
          </Pressable>
        </Link>
      </View>

      {category.description ? (
        <Text style={styles.description} numberOfLines={2}>{category.description}</Text>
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
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + spacing[4] }]}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isLoading && page > 1 ? <LoadingState /> : undefined
          }
        />
      ) : (
        <EmptyState
          title="No listings yet"
          message={`No active listings in ${category.name}. Check back soon.`}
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
    borderRadius: radius.md,
  },
  title: {
    flex: 1,
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.citron,
    textTransform: "capitalize",
  },
  description: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    fontSize: typography.bodySm,
    color: c.textSecondary,
    lineHeight: typography.bodySm * typography.lineHeightNormal,
  },
  list: { padding: spacing[4], gap: spacing[3] },
});