import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Linking,
} from "react-native";
import { useLocalSearchParams, Link, useRouter } from "expo-router";
import { useMemo } from "react";
import { colors, spacing, typography, radius, shadows } from "@/styles/tokens";
import {
  ArrowLeft,
  MapPin,
  Tag,
  Package,
  Wrench,
  Building2,
  BadgeCheck,
  Star,
  Clock,
} from "lucide-react-native";
import { useListing } from "@/lib/query/hooks/use-listing";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { MediaGallery, type MediaItem } from "@/components/composite/media-gallery";
import { ContactActions } from "@/components/listing/contact-actions";
import { DetailActions } from "@/components/listing/detail-actions";
import { ModerationOutcome } from "@/components/create/moderation-outcome";
import { ReactionBar } from "@/components/listing/reaction-bar";
import { CommentThread } from "@/components/composite/comment-thread";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { ListingDetail } from "@/types/search.types";

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  awaiting_payment: "Awaiting Payment",
  payment_processing: "Processing Payment",
  pending_review: "Pending Review",
  corrections_requested: "Corrections Requested",
  active: "Active",
  rejected: "Rejected",
  sold: "Sold",
  expired: "Expired",
  paused: "Paused",
  suspended: "Suspended",
};

const CATEGORY_ICONS: Record<string, typeof Tag> = {
  produce: Tag,
  products: Package,
  services: Wrench,
  finance: Building2,
  institutions: Building2,
};

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const session = useSessionRestore();
  const { data: listing, isLoading, isError, error, refetch } = useListing(id ?? "");

  const mediaItems = useMemo<MediaItem[]>(() => {
    if (!listing?.listing_image) return [];
    return [...listing.listing_image]
      .sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.display_order - b.display_order;
      })
      .filter((img) => img.image_url)
      .map((img) => ({
        id: img.id,
        url: img.image_url as string,
        alt: listing.title,
      }));
  }, [listing]);

  if (isLoading) {
    return (
      <View style={styles.center}>
        <LoadingState label="Loading listing..." />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <ErrorState
          title="Listing unavailable"
          message={error?.message}
          onRetry={() => refetch()}
        />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.center}>
        <EmptyState title="Listing not found" message="This listing may have been removed." />
      </View>
    );
  }

  const isOwnerView = listing.status !== undefined && listing.status !== "active";
  const statusLabel = listing.status ? STATUS_LABELS[listing.status] ?? listing.status : null;
  const CategoryIcon = listing.category ? CATEGORY_ICONS[listing.category.slug] ?? Tag : Tag;
  const sellerName = listing.seller?.full_name ?? "Seller";
  const locationText = [listing.location?.name, listing.geo_entity?.name]
    .filter(Boolean)
    .join(", ");

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.push("/(tabs)");
          }}
          hitSlop={12}
        >
          <ArrowLeft size={22} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <MediaGallery items={mediaItems} listingTitle={listing.title} />

        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{listing.title}</Text>
            {listing.is_featured ? (
              <View style={styles.featuredBadge}>
                <Star size={12} color={colors.copper} fill={colors.copper} />
                <Text style={styles.featuredText}>Featured</Text>
              </View>
            ) : null}
          </View>

          {statusLabel && isOwnerView ? (
            <View style={styles.statusBadge}>
              <Clock size={14} color={colors.copper} />
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          ) : null}

          {listing.status === "rejected" || listing.status === "corrections_requested" ? (
            <ModerationOutcome
              listingId={listing.id}
              status={listing.status}
            />
          ) : null}

          <View style={styles.priceRow}>
            <Text style={styles.price}>KES {formatPrice(listing.price)}</Text>
            {listing.price_unit ? (
              <Text style={styles.priceUnit}>/ {listing.price_unit}</Text>
            ) : null}
          </View>

          {listing.category ? (
            <View style={styles.metaRow}>
              <CategoryIcon size={16} color={colors.secondary} />
              <Text style={styles.metaText}>{listing.category.name}</Text>
            </View>
          ) : null}

          {locationText ? (
            <View style={styles.metaRow}>
              <MapPin size={16} color={colors.secondary} />
              <Text style={styles.metaText}>{locationText}</Text>
            </View>
          ) : null}

          {listing.quantity_available !== null && listing.quantity_available !== undefined ? (
            <View style={styles.metaRow}>
              <Package size={16} color={colors.secondary} />
              <Text style={styles.metaText}>
                {listing.quantity_available} {listing.quantity_unit ?? "units"} available
              </Text>
            </View>
          ) : null}

          {listing.condition && listing.condition !== "not_applicable" ? (
            <View style={styles.metaRow}>
              <Tag size={16} color={colors.secondary} />
              <Text style={styles.metaText}>
                Condition: {listing.condition.charAt(0).toUpperCase() + listing.condition.slice(1)}
              </Text>
            </View>
          ) : null}

          {listing.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{listing.description}</Text>
            </View>
          ) : null}

          {listing.seller ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Seller</Text>
              <View style={styles.sellerCard}>
                <View style={styles.sellerAvatar}>
                  <Text style={styles.sellerInitial}>
                    {sellerName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={styles.sellerInfo}>
                  <Text style={styles.sellerName}>{sellerName}</Text>
                  <Text style={styles.sellerType}>
                    {listing.seller.account_type.replace(/_/g, " ")}
                  </Text>
                </View>
                <BadgeCheck size={20} color={colors.secondary} />
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <ContactActions
              listingId={listing.id}
              contactPreferences={
                listing.contact_preferences
                  ? {
                      telephone: listing.contact_preferences.telephone,
                      whatsapp: listing.contact_preferences.whatsapp,
                    }
                  : null
              }
              sellerPhone={listing.seller?.phone_number ?? null}
            />
          </View>

          {listing.status === "active" ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Reactions</Text>
              <ReactionBar
                category="listings"
                offeringId={listing.id}
                likeCount={0}
                dislikeCount={0}
                ownReaction={null}
              />
            </View>
          ) : null}

          {listing.status === "active" ? (
            <View style={styles.section}>
              <CommentThread category="listings" offeringId={listing.id} />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <DetailActions
          listingId={listing.id}
          listingTitle={listing.title}
          publicUrl={`https://agrilink.ke/listings/${listing.id}`}
        />
      </View>
    </View>
  );
}

function formatPrice(price: number): string {
  return price.toLocaleString("en-KE", { maximumFractionDigits: 2 });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  center: { flex: 1, backgroundColor: colors.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[2],
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing[8] },
  body: { padding: spacing[4], gap: spacing[3] },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing[2] },
  title: {
    flex: 1,
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: colors.text,
    lineHeight: typography.lineHeightTight,
  },
  featuredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
  },
  featuredText: { fontSize: typography.metadata, color: colors.copper, fontWeight: "600" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  statusText: { fontSize: typography.metadata, color: colors.warningText, fontWeight: "600" },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: spacing[1] },
  price: { fontSize: 24, fontWeight: "700", color: colors.primary },
  priceUnit: { fontSize: typography.body, color: colors.textSecondary },
  metaRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  metaText: { fontSize: typography.bodySm, color: colors.text },
  section: { marginTop: spacing[4], gap: spacing[2] },
  sectionTitle: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  description: {
    fontSize: typography.body,
    color: colors.text,
    lineHeight: typography.lineHeightRelaxed,
  },
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  sellerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sellerInitial: { fontSize: 20, fontWeight: "700", color: colors.surface },
  sellerInfo: { flex: 1, gap: 2 },
  sellerName: { fontSize: typography.body, fontWeight: "600", color: colors.text },
  sellerType: { fontSize: typography.metadata, color: colors.textSecondary, textTransform: "capitalize" },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});