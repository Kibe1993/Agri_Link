import { StyleSheet, View, Text, Pressable, ScrollView, FlatList } from "react-native";
import { Link } from "expo-router";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { Search, MapPin } from "lucide-react-native";
import { useAuth } from "@clerk/expo";
import { useHomeFeed } from "@/lib/query/hooks/use-home-feed";
import {
  useRecommendations,
  useRecommendationFeedback,
} from "@/lib/query/hooks/use-recommendations";
import { useBehaviouralTracking } from "@/lib/query/hooks/use-behavioural-tracking";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { ListingSummary } from "@/types/search.types";

const categories = [
  { href: "/produce" as const, label: "Produce", description: "Fresh farm produce" },
  { href: "/products" as const, label: "Products", description: "Value-added products" },
  { href: "/services" as const, label: "Services", description: "Agricultural services" },
  { href: "/institutions" as const, label: "Institutions", description: "Institutional offerings" },
] as const;

export default function HomeScreen() {
  const { isLoaded, isSignedIn } = useAuth();
  const { items, isLoading, isError, error, refetch, source } = useHomeFeed(1, 10);

  const recommendationsQuery = useRecommendations(
    { limit: 4 },
    { enabled: isLoaded && isSignedIn },
  );
  const recommendations = recommendationsQuery.data?.recommendations ?? [];
  const feedbackMutation = useRecommendationFeedback();
  const { trackRecommendationClick } = useBehaviouralTracking();


  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.brandTitle}>Agrilink</Text>
        <Text style={styles.brandSubtitle}>Kenya&rsquo;s agricultural marketplace</Text>
      </View>

      <Link href="/(tabs)/search" style={styles.searchBar} asChild>
        <Pressable style={styles.searchInner}>
          <Search size={20} color={colors.textSecondary} />
          <Text style={styles.searchPlaceholder}>Search listings...</Text>
        </Pressable>
      </Link>

      <View style={styles.locationRow}>
        <MapPin size={16} color={colors.copper} />
        <Text style={styles.locationText}>All of Kenya</Text>
      </View>

      <Text style={styles.sectionTitle}>Categories</Text>
      <View style={styles.categoryGrid}>
        {categories.map((cat) => (
          <Link key={cat.href} href={cat.href} asChild>
            <Pressable style={styles.categoryCard}>
              <Text style={styles.categoryLabel}>{cat.label}</Text>
              <Text style={styles.categoryDesc}>{cat.description}</Text>
            </Pressable>
          </Link>
        ))}
      </View>

      {isSignedIn && recommendations.length > 0 ? (
        <View style={styles.recommendSection}>
          <Text style={styles.sectionTitle}>Recommended for you</Text>
          <View style={styles.recommendList}>
            {recommendations.map((rec) => {
              const c = rec.listing;
              const summary: ListingSummary = {
                id: c.id,
                slug: c.slug,
                title: c.title,
                price: c.price,
                price_unit: c.price_unit,
                condition: c.condition ?? "",
                is_featured: c.is_featured,
                created_at: c.created_at,
                category_id: c.category_id ?? "",
                category_name: c.category_name ?? "",
                category_slug: c.category_slug ?? "",
                seller_profile_id: c.seller_profile_id ?? "",
                seller_type: c.seller_type ?? "",
                primary_image_url: c.primary_image_url,
                county_name: c.geo_entity_name,
                locality: null,
              };
              return (
                <View key={c.id} style={styles.recommendCardWrap}>
                  <ListingCard
                    item={summary}
                    onPress={() => trackRecommendationClick(c.id, rec.relevanceScore)}
                  />
                  {rec.explanation ? (
                    <Text style={styles.recommendExplanation}>{rec.explanation}</Text>
                  ) : null}
                  <Pressable
                    style={styles.dismissBtn}
                    onPress={() =>
                      feedbackMutation.mutate({
                        listingId: c.id,
                        feedbackType: "dismissed",
                      })
                    }
                    disabled={feedbackMutation.isPending}
                  >
                    <Text style={styles.dismissText}>Not interested</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Recent Listings</Text>
      {isLoading ? (
        <LoadingState label="Loading listings..." />
      ) : isError ? (
        <ErrorState
          title="Failed to load listings"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : items.length > 0 ? (
        <View style={styles.feedList}>
          {source === "discovery" ? (
            <Text style={styles.feedLabel}>Personalized for you</Text>
          ) : null}
          {items.map((item) => (
            <ListingCard
              key={"listing_id" in item ? item.listing_id : item.id}
              item={item}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          title="No listings yet"
          message="Be the first to post a listing on Agrilink"
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], gap: spacing[4] },
  header: { marginTop: spacing[4] },
  brandTitle: { fontSize: 32, fontWeight: "700", color: colors.primary },
  brandSubtitle: { fontSize: typography.bodySm, color: colors.textSecondary, marginTop: spacing[1] },
  searchBar: {},
  searchInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchPlaceholder: { fontSize: typography.body, color: colors.textSecondary },
  locationRow: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
  locationText: { fontSize: typography.bodySm, color: colors.copper, fontWeight: "500" },
  sectionTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text, marginTop: spacing[2] },
  categoryGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing[3] },
  categoryCard: {
    flex: 1,
    minWidth: "45%" as unknown as number,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryLabel: { fontSize: typography.body, fontWeight: "600", color: colors.primary },
  categoryDesc: { fontSize: typography.metadata, color: colors.textSecondary, marginTop: spacing[1] },
  feedList: { gap: spacing[3] },
  feedLabel: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.copper,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  recommendSection: { gap: spacing[2] },
  recommendList: { gap: spacing[3] },
  recommendCardWrap: { gap: spacing[1] },
  recommendExplanation: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    lineHeight: 18,
    paddingHorizontal: spacing[1],
  },
  dismissBtn: {
    alignSelf: "flex-start",
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
  },
  dismissText: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    fontWeight: "500",
  },
});