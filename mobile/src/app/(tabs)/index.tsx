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
import type { CategoryTreeNode } from "@/types/category.types";

// ─── Static data ─────────────────────────────────────────────

type MarketArea = {
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

const MARKET_AREAS: MarketArea[] = [
  {
    name: "Produce",
    description: "Fresh agricultural produce — crops, livestock, poultry, and eggs from Kenyan farmers.",
    href: "/produce",
    icon: Sprout,
  },
  {
    name: "Products",
    description: "Farm equipment, inputs, tools, and machinery for your agricultural operations.",
    href: "/products",
    icon: ShoppingCart,
  },
  {
    name: "Services",
    description: "Professional agricultural services — consulting, veterinary, training, and more.",
    href: "/services",
    icon: Briefcase,
  },
  {
    name: "Finance",
    description: "Loans, savings, insurance, and grant programmes from verified institutions.",
    href: "/institutions",
    icon: Landmark,
  },
];

const TRUST_ITEMS = [
  { icon: ShieldCheck, text: "Verified sellers across Kenya" },
  { icon: MapPin, text: "All 47 counties covered" },
  { icon: Sprout, text: "Farm to market, directly" },
];

const HOW_IT_WORKS_STEPS = [
  { icon: Sprout, title: "Farmers", text: "List produce, livestock, and poultry. Reach buyers across all 47 counties." },
  { icon: Users, title: "Buyers", text: "Discover agricultural products and connect directly with sellers." },
  { icon: Store, title: "Suppliers", text: "Offer equipment, inputs, and machinery that farmers need to grow." },
  { icon: Wrench, title: "Service providers", text: "Veterinary care, soil testing, consulting, and farm support services." },
  { icon: Building2, title: "Institutions", text: "Finance, insurance, cooperatives, and agricultural support programmes." },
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
  const bottomInset = layout.bottomNavHeight + insets.bottom;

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

  // Split feed into featured and recent
  const featuredListings = items.filter((i) => "is_featured" in i && i.is_featured).slice(0, 4);
  const otherListings = items.filter((i) => !("is_featured" in i) || !i.is_featured).slice(0, 6);

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: bottomInset }]}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <Image source={logoImage} style={styles.logoImage} resizeMode="contain" />
        <Text style={styles.brandSubtitle}>Kenya&rsquo;s agricultural marketplace</Text>
      </View>

      {/* ── Search bar ── */}
      <Link href="/(tabs)/search" style={styles.searchBar} asChild>
        <Pressable style={styles.searchInner}>
          <Search size={20} color={colors.textSecondary} />
          <Text style={styles.searchPlaceholder}>Search listings...</Text>
        </Pressable>
      </Link>

      {/* ── Location row ── */}
      <View style={styles.locationRow}>
        <MapPin size={16} color={colors.copper} />
        <Text style={styles.locationText}>All of Kenya</Text>
      </View>

      {/* ── Hero ── */}
      <View style={styles.hero}>
        <ImageBackground source={heroImage} style={styles.heroImage} imageStyle={styles.heroImageInner}>
          <View style={styles.heroOverlay}>
            <Text style={styles.heroEyebrow}>Agricultural marketplace for Kenya</Text>
            <Text style={styles.heroTitle}>Where Agriculture Meets Opportunity.</Text>
            <Text style={styles.heroSubtitle}>
              Kenya&apos;s premier agricultural marketplace. Connecting farmers, buyers, suppliers, and institutions across all 47 counties.
            </Text>
            <View style={styles.heroActions}>
              <Pressable
                style={styles.heroBtnPrimary}
                onPress={() => router.push("/(tabs)/search")}
              >
                <Text style={styles.heroBtnPrimaryText}>Browse marketplace</Text>
                <ArrowRight size={16} color={colors.surface} />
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
              <Icon size={18} color={colors.primary} />
              <Text style={styles.trustText}>{item.text}</Text>
            </View>
          );
        })}
      </View>

      {/* ── Marketplace areas ── */}
      <Text style={styles.sectionTitle}>Marketplace areas</Text>
      <View style={styles.areasGrid}>
        {MARKET_AREAS.map((area) => {
          const Icon = area.icon;
          return (
            <Link key={area.name} href={area.href as `/produce`} asChild>
              <Pressable style={styles.areaCard}>
                <View style={styles.areaIconWrap}>
                  <Icon size={24} color={colors.primary} />
                </View>
                <Text style={styles.areaName}>{area.name}</Text>
                <Text style={styles.areaDescription}>{area.description}</Text>
              </Pressable>
            </Link>
          );
        })}
      </View>

      {/* ── Browse by category ── */}
      {mainCategories.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Browse by category</Text>
            <Link href="/(tabs)/search" asChild>
              <Pressable>
                <Text style={styles.seeAll}>View all</Text>
              </Pressable>
            </Link>
          </View>
          <View style={styles.categoryTileGrid}>
            {mainCategories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={cat.listing_type === "produce" ? "/produce" : cat.listing_type === "products" ? "/products" : "/(tabs)/search"}
                asChild
              >
                <Pressable style={styles.categoryTile}>
                  <Text style={styles.categoryTileName}>{cat.name}</Text>
                  <Text style={styles.categoryTileCount}>
                    {cat.subcategories?.length ?? 0} subcategories
                  </Text>
                </Pressable>
              </Link>
            ))}
          </View>
        </>
      )}

      {/* ── Featured listings ── */}
      {featuredListings.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Featured listings</Text>
            <Link href="/(tabs)/search" asChild>
              <Pressable>
                <Text style={styles.seeAll}>See all</Text>
              </Pressable>
            </Link>
          </View>
          <View style={styles.feedList}>
            {featuredListings.map((item) => (
              <ListingCard
                key={"listing_id" in item ? item.listing_id : item.id}
                item={item}
              />
            ))}
          </View>
        </>
      )}

      {/* ── Recently added ── */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recently added</Text>
        <Link href="/(tabs)/search" asChild>
          <Pressable>
            <Text style={styles.seeAll}>See all</Text>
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

      {/* ── Recommended for you ── */}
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
        <Text style={styles.sectionTitle}>Services highlights</Text>
        <Link href="/services" asChild>
          <Pressable>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </Link>
      </View>
      {services.length > 0 ? (
        <View style={styles.cardGrid}>
          {services.map((s) => (
            <Link key={s.id} href={`/services/${s.slug}`} asChild>
              <Pressable style={styles.highlightCard}>
                <Text style={styles.highlightTitle}>{s.title}</Text>
                {s.description ? (
                  <Text style={styles.highlightDesc} numberOfLines={2}>{s.description}</Text>
                ) : null}
                {s.price != null ? (
                  <Text style={styles.highlightPrice}>KES {s.price.toLocaleString()}</Text>
                ) : s.pricing_model ? (
                  <Text style={styles.highlightPrice}>{s.pricing_model}</Text>
                ) : null}
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <EmptyState
          title="No services yet"
          message="Service providers will appear here once they list their offerings."
        />
      )}

      {/* ── Finance highlights ── */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Finance highlights</Text>
        <Link href="/institutions" asChild>
          <Pressable>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </Link>
      </View>
      {financeOfferings.length > 0 ? (
        <View style={styles.cardGrid}>
          {financeOfferings.map((f) => (
            <Link key={f.id} href={`/institutions/${f.slug}`} asChild>
              <Pressable style={styles.highlightCard}>
                <Text style={styles.highlightTitle}>{f.title}</Text>
                {f.description ? (
                  <Text style={styles.highlightDesc} numberOfLines={2}>{f.description}</Text>
                ) : null}
                {f.loan_amount_min != null && f.loan_amount_max != null ? (
                  <Text style={styles.highlightPrice}>
                    KES {f.loan_amount_min.toLocaleString()} – {f.loan_amount_max.toLocaleString()}
                  </Text>
                ) : null}
                {f.interest_rate_min != null ? (
                  <Text style={styles.highlightRate}>
                    {f.interest_rate_min}%{f.interest_rate_max != null ? ` – ${f.interest_rate_max}%` : ""} interest
                  </Text>
                ) : null}
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <EmptyState
          title="No finance products yet"
          message="Financial institutions will appear here once they list their offerings."
        />
      )}

      {/* ── How it works ── */}
      <View style={styles.howItWorks}>
        <Text style={styles.howItWorksTitle}>How Agrilink connects the ecosystem</Text>
        {HOW_IT_WORKS_STEPS.map((step, i) => {
          const Icon = step.icon;
          return (
            <View key={i} style={styles.step}>
              <View style={styles.stepIconWrap}>
                <Icon size={20} color={colors.primary} />
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>{step.title}</Text>
                <Text style={styles.stepText}>{step.text}</Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* ── CTA section ── */}
      <View style={styles.ctaSection}>
        <Text style={styles.ctaTitle}>Ready to grow your agricultural business?</Text>
        <Text style={styles.ctaText}>
          Join Agrilink today. List your products, reach buyers across Kenya and grow your market.
        </Text>
        <View style={styles.ctaActions}>
          <Pressable
            style={styles.ctaPrimary}
            onPress={() => router.push("/create/1")}
          >
            <Text style={styles.ctaPrimaryText}>Start selling</Text>
            <ArrowRight size={16} color={colors.surface} />
          </Pressable>
          <Pressable
            style={styles.ctaSecondary}
            onPress={() => router.push("/(tabs)/search")}
          >
            <Text style={styles.ctaSecondaryText}>Browse marketplace</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], gap: spacing[4] },

  // Header
  header: { marginTop: spacing[4], alignItems: "center" as const },
  logoImage: { width: 180, height: 48, resizeMode: "contain" as const },
  brandTitle: { fontSize: 32, fontWeight: "700", color: colors.primary },
  brandSubtitle: { fontSize: typography.bodySm, color: colors.textSecondary, marginTop: spacing[1] },

  // Search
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

  // Location
  locationRow: { flexDirection: "row", alignItems: "center", gap: spacing[1] },
  locationText: { fontSize: typography.bodySm, color: colors.copper, fontWeight: "500" },

  // Hero
  hero: {
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroImage: {
    width: "100%" as unknown as number,
    minHeight: 280,
  },
  heroImageInner: {
    borderRadius: radius.xl,
  },
  heroOverlay: {
    flex: 1,
    padding: spacing[5],
    gap: spacing[2],
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "flex-end" as const,
  },
  heroEyebrow: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.copper,
    textTransform: "uppercase" as const,
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.surface,
    lineHeight: 32,
  },
  heroSubtitle: {
    fontSize: typography.bodySm,
    color: colors.surface,
    opacity: 0.9,
    lineHeight: typography.bodySm * typography.lineHeightNormal,
  },
  heroActions: { flexDirection: "row", gap: spacing[2], marginTop: spacing[2], flexWrap: "wrap" as const },
  heroBtnPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: colors.primary,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
  },
  heroBtnPrimaryText: { fontSize: typography.bodySm, fontWeight: "600", color: colors.surface },
  heroBtnSecondary: {
    backgroundColor: "transparent",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  heroBtnSecondaryText: { fontSize: typography.bodySm, fontWeight: "600", color: colors.primary },

  // Trust bar
  trustBar: {
    flexDirection: "row",
    flexWrap: "wrap" as const,
    gap: spacing[3],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
  },
  trustItem: { flexDirection: "row", alignItems: "center", gap: spacing[1], flex: 1, minWidth: "45%" as unknown as number },
  trustText: { fontSize: typography.metadata, color: colors.textSecondary, fontWeight: "500", flexShrink: 1 },

  // Section headers
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text, marginTop: spacing[2] },
  seeAll: { fontSize: typography.bodySm, color: colors.primary, fontWeight: "600" },

  // Marketplace areas
  areasGrid: { flexDirection: "row", flexWrap: "wrap" as const, gap: spacing[3] },
  areaCard: {
    flex: 1,
    minWidth: "45%" as unknown as number,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
    gap: spacing[1],
    borderWidth: 1,
    borderColor: colors.border,
  },
  areaIconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.ivory,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[1],
  },
  areaName: { fontSize: typography.body, fontWeight: "700", color: colors.text },
  areaDescription: { fontSize: typography.metadata, color: colors.textSecondary, lineHeight: 18 },

  // Category tiles
  categoryTileGrid: { flexDirection: "row", flexWrap: "wrap" as const, gap: spacing[2] },
  categoryTile: {
    flex: 1,
    minWidth: "30%" as unknown as number,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  categoryTileName: { fontSize: typography.bodySm, fontWeight: "600", color: colors.text },
  categoryTileCount: { fontSize: typography.metadata, color: colors.textSecondary, marginTop: 2 },

  // Listings feed
  feedList: { gap: spacing[3] },
  feedLabel: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.copper,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },

  // Recommendations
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

  // Services & Finance cards
  cardGrid: { gap: spacing[3] },
  highlightCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing[4],
    gap: spacing[1],
    borderWidth: 1,
    borderColor: colors.border,
  },
  highlightTitle: { fontSize: typography.body, fontWeight: "700", color: colors.text },
  highlightDesc: { fontSize: typography.metadata, color: colors.textSecondary, lineHeight: 18 },
  highlightPrice: { fontSize: typography.bodySm, fontWeight: "600", color: colors.primary, marginTop: spacing[1] },
  highlightRate: { fontSize: typography.metadata, color: colors.copper, fontWeight: "500" },

  // How it works
  howItWorks: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[3],
  },
  howItWorksTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text, textAlign: "center" as const },
  step: { flexDirection: "row", gap: spacing[3], alignItems: "flex-start" },
  stepIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.ivory,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepContent: { flex: 1, gap: 2 },
  stepTitle: { fontSize: typography.bodySm, fontWeight: "700", color: colors.text },
  stepText: { fontSize: typography.metadata, color: colors.textSecondary, lineHeight: 18 },

  // CTA
  ctaSection: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing[5],
    gap: spacing[2],
    alignItems: "center",
  },
  ctaTitle: { fontSize: typography.cardHeading, fontWeight: "800", color: colors.surface, textAlign: "center" as const },
  ctaText: { fontSize: typography.bodySm, color: colors.surface, opacity: 0.9, textAlign: "center" as const, lineHeight: 20 },
  ctaActions: { flexDirection: "row", gap: spacing[2], marginTop: spacing[2], flexWrap: "wrap" as const, justifyContent: "center" as const },
  ctaPrimary: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: colors.surface,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
  },
  ctaPrimaryText: { fontSize: typography.bodySm, fontWeight: "700", color: colors.primary },
  ctaSecondary: {
    backgroundColor: "transparent",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.surface,
  },
  ctaSecondaryText: { fontSize: typography.bodySm, fontWeight: "600", color: colors.surface },
});