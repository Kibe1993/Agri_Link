import { StyleSheet, View, Text, Pressable, ScrollView, ImageBackground, Image } from "react-native";
import { Link, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import heroImage from "@/../assets/hero.png";
import logoImage from "@/../assets/agrilink-logo.png";
import {
  Search,
  MapPin,
  Sprout,
  ShoppingCart,
  Briefcase,
  Landmark,
  ShieldCheck,
  PackageSearch,
  Users,
  Store,
  Wrench,
  Building2,
  ArrowRight,
  ChevronRight,
  type LucideIcon,
} from "lucide-react-native";
import { useAuth } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";
import { useHomeFeed } from "@/lib/query/hooks/use-home-feed";
import { useCategoryTree } from "@/lib/query/hooks/use-categories";
import {
  useRecommendations,
  useRecommendationFeedback,
} from "@/lib/query/hooks/use-recommendations";
import { useBehaviouralTracking } from "@/lib/query/hooks/use-behavioural-tracking";
import { getApiClient } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import { ListingCard } from "@/components/composite/listing-card";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { ListingSummary } from "@/types/search.types";

// ─── Static data ─────────────────────────────────────────────

type MarketArea = {
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

const MARKET_AREAS: MarketArea[] = [
  { name: "Produce", description: "Fresh from Kenyan farms", href: "/produce", icon: Sprout },
  { name: "Products", description: "Equipment & inputs", href: "/products", icon: ShoppingCart },
  { name: "Services", description: "Pro agricultural services", href: "/services", icon: Briefcase },
  { name: "Finance", description: "Loans, insurance & grants", href: "/institutions", icon: Landmark },
];

const TRUST_ITEMS = [
  { icon: ShieldCheck, text: "Verified sellers" },
  { icon: MapPin, text: "47 counties" },
  { icon: Sprout, text: "Farm to market" },
];

// ─── Service/Finance fetch helpers ───────────────────────────

type ServiceHighlight = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  pricing_model: string | null;
  price: number | null;
};

type FinanceHighlight = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  offering_type: string | null;
  loan_amount_min: number | null;
  loan_amount_max: number | null;
  interest_rate_min: number | null;
  interest_rate_max: number | null;
};

async function fetchServices(): Promise<ServiceHighlight[]> {
  try {
    const res = await getApiClient().get(endpoints.serviceOfferings, {
      params: { limit: 4, status: "active" },
    });
    const body = res.data as { services?: ServiceHighlight[] } | ServiceHighlight[];
    return Array.isArray(body) ? body : (body?.services ?? []);
  } catch {
    return [];
  }
}

async function fetchFinance(): Promise<FinanceHighlight[]> {
  try {
    const res = await getApiClient().get(endpoints.institutionalOfferings, {
      params: { limit: 4, status: "active" },
    });
    const body = res.data as { offerings?: FinanceHighlight[] } | FinanceHighlight[];
    return Array.isArray(body) ? body : (body?.offerings ?? []);
  } catch {
    return [];
  }
}

// ─── Component ───────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const insets = useSafeAreaInsets();
  const bottomInset = layout.bottomNavHeight + insets.bottom + 32;

  const { items, isLoading, isError, error, refetch, source } = useHomeFeed(1, 10);
  const categoryTreeQuery = useCategoryTree();
  const categoryTree = categoryTreeQuery.data ?? [];
  const mainCategories = categoryTree.filter((c) => c.parent_id === null);

  const servicesQuery = useQuery({
    queryKey: ["home-services"],
    queryFn: fetchServices,
    staleTime: 1000 * 60 * 5,
  });
  const services = servicesQuery.data ?? [];

  const financeQuery = useQuery({
    queryKey: ["home-finance"],
    queryFn: fetchFinance,
    staleTime: 1000 * 60 * 5,
  });
  const financeOfferings = financeQuery.data ?? [];

  const recommendationsQuery = useRecommendations(
    { limit: 4 },
    { enabled: isLoaded && isSignedIn },
  );
  const recommendations = recommendationsQuery.data?.recommendations ?? [];
  const feedbackMutation = useRecommendationFeedback();
  const { trackRecommendationClick } = useBehaviouralTracking();

  const featuredListings = items.filter((i) => "is_featured" in i && i.is_featured).slice(0, 4);
  const otherListings = items.filter((i) => !("is_featured" in i) || !i.is_featured).slice(0, 6);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: bottomInset }]}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header: logo left, Home label right ── */}
      <View style={styles.header}>
        <Image source={logoImage} style={styles.logoImage} resizeMode="contain" />
        <View style={styles.headerRight}>
          <Text style={styles.homeLabel}>Home</Text>
          <View style={styles.locationChip}>
            <MapPin size={11} color={colors.citron} />
            <Text style={styles.locationText}>All of Kenya</Text>
          </View>
        </View>
      </View>

      {/* ── Search bar ── */}
      <Link href="/(tabs)/search" style={styles.searchBar} asChild>
        <Pressable style={styles.searchInner}>
          <Search size={18} color={colors.bone48} />
          <Text style={styles.searchPlaceholder}>Search listings...</Text>
          <View style={styles.searchBadge}>
            <Text style={styles.searchBadgeText}>AI</Text>
          </View>
        </Pressable>
      </Link>

      {/* ── Hero (compact, visible CTAs) ── */}
      <View style={styles.hero}>
        <ImageBackground source={heroImage} style={styles.heroImage} imageStyle={styles.heroImageInner}>
          <View style={styles.heroOverlay}>
            <Text style={styles.heroEyebrow}>AGRILINK · KENYA</Text>
            <Text style={styles.heroTitle}>Where agriculture meets opportunity</Text>
            <Text style={styles.heroSubtitle}>
              Connect with farmers, buyers, suppliers & institutions across all 47 counties.
            </Text>
            <View style={styles.heroActions}>
              <Pressable
                style={styles.heroBtnPrimary}
                onPress={() => router.push("/(tabs)/search")}
              >
                <Text style={styles.heroBtnPrimaryText}>Browse marketplace</Text>
                <ArrowRight size={15} color={colors.ink} />
              </Pressable>
              <Pressable
                style={styles.heroBtnSecondary}
                onPress={() => router.push("/create/1")}
              >
                <Text style={styles.heroBtnSecondaryText}>Post a listing</Text>
              </Pressable>
            </View>
          </View>
        </ImageBackground>
      </View>

      {/* ── Trust bar ── */}
      <View style={styles.trustBar}>
        {TRUST_ITEMS.map((item, i) => {
          const Icon = item.icon;
          return (
            <View key={i} style={styles.trustItem}>
              <Icon size={14} color={colors.citron} strokeWidth={1.7} />
              <Text style={styles.trustText}>{item.text}</Text>
            </View>
          );
        })}
      </View>

      {/* ── Marketplace areas (horizontal cards) ── */}
      <Text style={styles.sectionTitle}>Marketplace</Text>
      <View style={styles.areasRow}>
        {MARKET_AREAS.map((area) => {
          const Icon = area.icon;
          return (
            <Link key={area.name} href={area.href as `/produce`} asChild>
              <Pressable style={styles.areaCard}>
                <View style={styles.areaIconWrap}>
                  <Icon size={20} color={colors.citron} strokeWidth={1.7} />
                </View>
                <Text style={styles.areaName}>{area.name}</Text>
                <Text style={styles.areaDescription}>{area.description}</Text>
              </Pressable>
            </Link>
          );
        })}
      </View>

      {/* ── Featured listings (horizontal scroll) ── */}
      {featuredListings.length > 0 && (
        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured</Text>
            <Link href="/(tabs)/search" asChild>
              <Pressable style={styles.seeAllBtn}>
                <Text style={styles.seeAllText}>See all</Text>
                <ChevronRight size={12} color={colors.bone48} strokeWidth={2} />
              </Pressable>
            </Link>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalScroll}
          >
            {featuredListings.map((item) => (
              <View key={"listing_id" in item ? item.listing_id : item.id} style={styles.carouselItem}>
                <ListingCard item={item} variant="compact" />
              </View>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Recently added (vertical feed) ── */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recently added</Text>
        <Link href="/(tabs)/search" asChild>
          <Pressable style={styles.seeAllBtn}>
            <Text style={styles.seeAllText}>See all</Text>
            <ChevronRight size={12} color={colors.bone48} strokeWidth={2} />
          </Pressable>
        </Link>
      </View>
      {isLoading ? (
        <LoadingState label="Loading listings..." />
      ) : isError ? (
        <ErrorState
          title="Failed to load listings"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : otherListings.length > 0 ? (
        <View style={styles.feedList}>
          {source === "discovery" ? (
            <Text style={styles.feedLabel}>Personalized for you</Text>
          ) : null}
          {otherListings.map((item) => (
            <ListingCard
              key={"listing_id" in item ? item.listing_id : item.id}
              item={item}
            />
          ))}
        </View>
      ) : (
        <EmptyState
          title="No listings yet"
          message="Be the first to list your agricultural products on Agrilink."
        />
      )}

      {/* ── Browse by category (horizontal chips) ── */}
      {mainCategories.length > 0 && (
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryChips}
          >
            {mainCategories.map((cat) => (
              <Link
                key={cat.id}
                href={cat.listing_type === "produce" ? "/produce" : cat.listing_type === "products" ? "/products" : "/(tabs)/search"}
                asChild
              >
                <Pressable style={styles.categoryChip}>
                  <Text style={styles.categoryChipText}>{cat.name}</Text>
                </Pressable>
              </Link>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Recommended for you ── */}
      {isSignedIn && recommendations.length > 0 ? (
        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Recommended for you</Text>
          <View style={styles.feedList}>
            {recommendations.map((rec) => {
              const c = rec.listing;
              const summary: ListingSummary = {
                id: c.id,
                slug: c.slug,
                title: c.title,
                price: c.price,
                price_type: "fixed",
                price_unit: c.price_unit,
                condition: c.condition ?? "",
                is_featured: c.is_featured,
                created_at: c.created_at,
                category_id: c.category_id ?? "",
                category_name: c.category_name ?? "",
                category_slug: c.category_slug ?? "",
                custom_category: null,
                display_category_name: c.category_name ?? "",
                seller_profile_id: c.seller_profile_id ?? "",
                seller_type: c.seller_type ?? "",
                primary_image_url: c.primary_image_url,
                county_name: c.geo_entity_name,
                locality: null,
                description: null,
                seller_name: null,
                seller_avatar_url: null,
                comment_count: 0,
                favorite_count: 0,
                dislike_count: 0,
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

      {/* ── Services highlights ── */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Services</Text>
        <Link href="/services" asChild>
          <Pressable style={styles.seeAllBtn}>
            <Text style={styles.seeAllText}>See all</Text>
            <ChevronRight size={12} color={colors.bone48} strokeWidth={2} />
          </Pressable>
        </Link>
      </View>
      {services.length > 0 ? (
        <View style={styles.cardList}>
          {services.map((s) => (
            <Link key={s.id} href={`/services/${s.slug}`} asChild>
              <Pressable style={styles.highlightCard}>
                <Text style={styles.highlightTitle}>{s.title}</Text>
                {s.description ? (
                  <Text style={styles.highlightDesc} numberOfLines={2}>{s.description}</Text>
                ) : null}
                <View style={styles.highlightFooter}>
                  {s.price != null ? (
                    <Text style={styles.highlightPrice}>KES {s.price.toLocaleString()}</Text>
                  ) : s.pricing_model ? (
                    <Text style={styles.highlightPrice}>{s.pricing_model}</Text>
                  ) : null}
                  <ChevronRight size={14} color={colors.citron} strokeWidth={2} />
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>No services listed yet.</Text>
      )}

      {/* ── Finance highlights ── */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Finance</Text>
        <Link href="/institutions" asChild>
          <Pressable style={styles.seeAllBtn}>
            <Text style={styles.seeAllText}>See all</Text>
            <ChevronRight size={12} color={colors.bone48} strokeWidth={2} />
          </Pressable>
        </Link>
      </View>
      {financeOfferings.length > 0 ? (
        <View style={styles.cardList}>
          {financeOfferings.map((f) => (
            <Link key={f.id} href={`/institutions/${f.slug}`} asChild>
              <Pressable style={styles.highlightCard}>
                <Text style={styles.highlightTitle}>{f.title}</Text>
                {f.description ? (
                  <Text style={styles.highlightDesc} numberOfLines={2}>{f.description}</Text>
                ) : null}
                <View style={styles.highlightFooter}>
                  {f.loan_amount_min != null && f.loan_amount_max != null ? (
                    <Text style={styles.highlightPrice}>
                      KES {f.loan_amount_min.toLocaleString()} – {f.loan_amount_max.toLocaleString()}
                    </Text>
                  ) : null}
                  {f.interest_rate_min != null ? (
                    <Text style={styles.highlightRate}>
                      {f.interest_rate_min}%{f.interest_rate_max != null ? ` – ${f.interest_rate_max}%` : ""}
                    </Text>
                  ) : null}
                  <ChevronRight size={14} color={colors.citron} strokeWidth={2} />
                </View>
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <Text style={styles.emptyText}>No finance products listed yet.</Text>
      )}

      {/* ── CTA section ── */}
      <View style={styles.ctaSection}>
        <Text style={styles.ctaTitle}>Ready to grow?</Text>
        <Text style={styles.ctaText}>
          List your products, reach buyers across Kenya and grow your market.
        </Text>
        <Pressable
          style={styles.ctaPrimary}
          onPress={() => router.push("/create/1")}
        >
          <Text style={styles.ctaPrimaryText}>Start selling</Text>
          <ArrowRight size={15} color={colors.ink} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink },
  content: { paddingHorizontal: 22, gap: 14 },

  // Header — logo left, Home + location right
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  logoImage: { width: 140, height: 38 },
  headerRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  homeLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.bone,
    letterSpacing: -0.2,
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: colors.cardDark,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.bone11,
  },
  locationText: {
    fontSize: 10,
    color: colors.bone72,
    fontWeight: "500",
  },

  // Search
  searchBar: {},
  searchInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.cardDark,
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.bone09,
  },
  searchPlaceholder: { flex: 1, fontSize: 14, color: colors.bone48 },
  searchBadge: {
    backgroundColor: colors.citron12,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  searchBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.citron,
    letterSpacing: 0.5,
  },

  // Hero — compact with visible CTAs
  hero: {
    borderRadius: 22,
    overflow: "hidden",
    backgroundColor: colors.canopy,
  },
  heroImage: {
    width: "100%" as unknown as number,
    height: 200,
  },
  heroImageInner: { borderRadius: 22 },
  heroOverlay: {
    flex: 1,
    padding: 16,
    gap: 6,
    backgroundColor: "rgba(11, 31, 24, 0.72)",
    justifyContent: "flex-end" as const,
  },
  heroEyebrow: {
    fontSize: 9,
    fontWeight: "700",
    color: colors.citron,
    textTransform: "uppercase" as const,
    letterSpacing: 1.2,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.bone,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  heroSubtitle: {
    fontSize: 13,
    color: colors.bone72,
    lineHeight: 18,
  },
  heroActions: { flexDirection: "row", gap: 8, marginTop: 8 },
  heroBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.citron,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  heroBtnPrimaryText: { fontSize: 13, fontWeight: "700", color: colors.ink },
  heroBtnSecondary: {
    backgroundColor: "transparent",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.bone48,
  },
  heroBtnSecondaryText: { fontSize: 13, fontWeight: "600", color: colors.bone },

  // Trust bar
  trustBar: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: 2,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flex: 1,
  },
  trustText: {
    fontSize: 11,
    color: colors.bone72,
    fontWeight: "500",
  },

  // Section headers
  sectionWrap: { gap: 8 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.bone,
    letterSpacing: -0.3,
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  seeAllText: {
    fontSize: 12,
    color: colors.bone48,
    fontWeight: "500",
  },

  // Marketplace areas — 2x2 grid
  areasRow: {
    flexDirection: "row",
    flexWrap: "wrap" as const,
    gap: 9,
  },
  areaCard: {
    flex: 1,
    minWidth: "47%" as unknown as number,
    backgroundColor: colors.cardDark,
    borderRadius: 16,
    padding: 13,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.bone08,
  },
  areaIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.citron12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  areaName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.bone,
  },
  areaDescription: {
    fontSize: 11,
    color: colors.bone48,
    lineHeight: 15,
  },

  // Horizontal scroll
  horizontalScroll: { gap: 10, paddingRight: 22 },
  carouselItem: { width: 280 },

  // Listings feed
  feedList: { gap: 12 },
  feedLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.citron,
    textTransform: "uppercase" as const,
    letterSpacing: 0.8,
  },

  // Category chips
  categoryChips: { gap: 8, paddingRight: 22 },
  categoryChip: {
    backgroundColor: colors.cardDark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.bone09,
  },
  categoryChipText: {
    fontSize: 13,
    color: colors.bone,
    fontWeight: "500",
  },

  // Recommendations
  recommendCardWrap: { gap: 4 },
  recommendExplanation: {
    fontSize: 11,
    color: colors.bone48,
    lineHeight: 16,
    paddingHorizontal: 4,
  },
  dismissBtn: {
    alignSelf: "flex-start",
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  dismissText: {
    fontSize: 11,
    color: colors.bone48,
    fontWeight: "500",
  },

  // Services & Finance cards
  cardList: { gap: 9 },
  highlightCard: {
    backgroundColor: colors.cardDark,
    borderRadius: 16,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.bone08,
  },
  highlightTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.bone,
  },
  highlightDesc: {
    fontSize: 12,
    color: colors.bone48,
    lineHeight: 17,
  },
  highlightFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  highlightPrice: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.citron,
  },
  highlightRate: {
    fontSize: 12,
    color: colors.bone48,
    fontWeight: "500",
  },
  emptyText: {
    fontSize: 13,
    color: colors.bone48,
    paddingVertical: 8,
  },

  // CTA
  ctaSection: {
    backgroundColor: colors.cardDark,
    borderRadius: 22,
    padding: 20,
    gap: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.bone08,
  },
  ctaTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.bone,
    letterSpacing: -0.3,
  },
  ctaText: {
    fontSize: 13,
    color: colors.bone72,
    textAlign: "center" as const,
    lineHeight: 18,
  },
  ctaPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.citron,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 999,
    marginTop: 4,
  },
  ctaPrimaryText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
});