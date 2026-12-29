import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useCallback, useEffect, useState } from "react";
import { colors, spacing, typography, radius, shadows } from "@/styles/tokens";
import { useRecommendations } from "@/lib/query/hooks/use-recommendations";
import { useBehaviouralTracking } from "@/lib/query/hooks/use-behavioural-tracking";
import { ListingCard } from "@/components/composite/listing-card";
import {
  MapPin,
  Tag,
  Package,
  Wrench,
  Building2,
  BadgeCheck,
  Star,
  Clock,
  Send,
  RefreshCw,
  Pause,
  CheckCircle,
  Play,
  Sparkles,
} from "lucide-react-native";
import {
  useListing,
  usePublishListing,
  useRenewListing,
  usePauseListing,
  useMarkListingSold,
  useReactivateListing,
} from "@/lib/query/hooks/use-listing";
import { useInitiatePayment } from "@/lib/query/hooks/use-payment";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { MediaGallery, type MediaItem } from "@/components/composite/media-gallery";
import { ContactActions } from "@/components/listing/contact-actions";
import { DetailActions } from "@/components/listing/detail-actions";
import { PhoneNumberPrompt } from "@/components/phone-number-prompt";
import { ModerationOutcome } from "@/components/create/moderation-outcome";
import { ReactionBar } from "@/components/listing/reaction-bar";
import { CommentThread } from "@/components/composite/comment-thread";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import { useOfferingReactionState } from "@/lib/query/hooks/use-interactions";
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
  const publishMutation = usePublishListing();
  const renewMutation = useRenewListing();
  const pauseMutation = usePauseListing();
  const markSoldMutation = useMarkListingSold();
  const reactivateMutation = useReactivateListing();
  const featureMutation = useInitiatePayment();

  const { trackListingView } = useBehaviouralTracking();
  const reactionState = useOfferingReactionState("listings", id ?? "");
  const [needsPhoneNumber, setNeedsPhoneNumber] = useState(false);

  // NF-01 fix: useRecommendations must be called unconditionally (Rules of Hooks).
  // Previously this was called after early returns, causing a crash on every load.
  const recommendationsQuery = useRecommendations(
    {
      categoryId: listing?.category?.id,
      excludeListingIds: listing ? [listing.id] : [],
      limit: 6,
    },
    { enabled: !!listing && listing.status === "active" },
  );

  useEffect(() => {
    if (listing && listing.status === "active") {
      trackListingView(listing.id, {
        category_id: listing.category?.id,
        seller_profile_id: listing.seller?.id,
      });
    }
  }, [listing, trackListingView]);

  const handleOwnerAction = useCallback(
    (
      mutation: { mutate: (id: string, handlers?: { onSuccess?: () => void; onError?: (e: Error) => void }) => void },
      label: string,
    ) => {
      if (!listing) return;
      Alert.alert(label, `Are you sure you want to ${label.toLowerCase()} this listing?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: label,
          onPress: () =>
            mutation.mutate(listing.id, {
              onSuccess: () => {
                Alert.alert("Done", `Listing ${label.toLowerCase()}d successfully.`);
                refetch();
              },
              onError: (err: Error) => Alert.alert("Failed", err.message),
            }),
        },
      ]);
    },
    [listing, refetch],
  );

  const handlePublish = useCallback(
    (phoneOverride?: string) => {
      if (!listing) return;
      publishMutation.mutate(
        {
          id: listing.id,
          input: phoneOverride ? { phone_number: phoneOverride } : undefined,
        },
        {
          onSuccess: (result) => {
            setNeedsPhoneNumber(false);
            if (result.status === "active") {
              Alert.alert("Published", result.message ?? "Your listing is now live.", [
                { text: "OK", onPress: () => refetch() },
              ]);
            } else if (result.status === "pending") {
              Alert.alert(
                "Payment required",
                result.customerMessage ?? `Publishing fee: KES ${result.fee}`,
                [
                  {
                    text: "Pay now",
                    onPress: () => router.push("/profile/credits"),
                  },
                  { text: "Later", style: "cancel" },
                ],
              );
            }
          },
          onError: (err: Error) => {
            if (/phone number/i.test(err.message)) {
              setNeedsPhoneNumber(true);
            } else {
              Alert.alert("Publish failed", err.message);
            }
          },
        },
      );
    },
    [listing, publishMutation, refetch, router],
  );

  const handleFeature = useCallback(() => {
    if (!listing) return;
    Alert.alert(
      "Feature this listing",
      "A featured listing appears at the top of search results with a sponsored badge. A small fee applies.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue to pay",
          onPress: () => {
            if (!listing) return;
            featureMutation.mutate(
              { featured_listing_id: listing.id },
              {
                onSuccess: (result) => {
                  Alert.alert(
                    "Payment initiated",
                    result.customerMessage ?? "Check your phone for the M-Pesa prompt.",
                    [{ text: "OK", onPress: () => refetch() }],
                  );
                },
                onError: (err: Error) => Alert.alert("Failed", err.message),
              },
            );
          },
        },
      ],
    );
  }, [listing, featureMutation, refetch]);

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
        thumbnailUrl: img.thumbnail_url,
        alt: listing.title,
        mediaType: "image" as const,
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


  const similarListings = recommendationsQuery.data?.recommendations ?? [];

  return (
    <View style={styles.container}>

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
                    {(listing.seller.account_type ?? "seller").replace(/_/g, " ")}
                  </Text>
                </View>
                <BadgeCheck size={20} color={colors.secondary} />
              </View>
            </View>
          ) : null}

          {isOwnerView ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Listing Actions</Text>
              <View style={styles.ownerActions}>
                {listing.status === "active" ? (
                  <>
                    <Pressable
                      style={styles.ownerActionBtn}
                      onPress={() => handleOwnerAction(pauseMutation, "Pause")}
                      disabled={pauseMutation.isPending}
                    >
                      <Pause size={16} color={colors.warningText} />
                      <Text style={styles.ownerActionText}>Pause</Text>
                    </Pressable>
                    <Pressable
                      style={styles.ownerActionBtn}
                      onPress={() => handleOwnerAction(markSoldMutation, "Mark Sold")}
                      disabled={markSoldMutation.isPending}
                    >
                      <CheckCircle size={16} color={colors.successText} />
                      <Text style={styles.ownerActionText}>Mark Sold</Text>
                    </Pressable>
                    <Pressable
                      style={styles.ownerActionBtn}
                      onPress={() => handleOwnerAction(renewMutation, "Renew")}
                      disabled={renewMutation.isPending}
                    >
                      <RefreshCw size={16} color={colors.primary} />
                      <Text style={styles.ownerActionText}>Renew</Text>
                    </Pressable>
                    {!listing.is_featured ? (
                      <Pressable
                        style={[styles.ownerActionBtn, styles.featureBtn]}
                        onPress={handleFeature}
                        disabled={featureMutation.isPending}
                      >
                        <Sparkles size={16} color={colors.copper} />
                        <Text style={[styles.ownerActionText, { color: colors.copper }]}>
                          {featureMutation.isPending ? "Processing..." : "Feature"}
                        </Text>
                      </Pressable>
                    ) : null}
                  </>
                ) : null}
                {listing.status === "paused" ? (
                  <Pressable
                    style={styles.ownerActionBtn}
                    onPress={() => handleOwnerAction(reactivateMutation, "Reactivate")}
                    disabled={reactivateMutation.isPending}
                  >
                    <Play size={16} color={colors.successText} />
                    <Text style={styles.ownerActionText}>Reactivate</Text>
                  </Pressable>
                ) : null}
                {listing.status === "expired" ? (
                  <Pressable
                    style={styles.ownerActionBtn}
                    onPress={() => handleOwnerAction(renewMutation, "Renew")}
                    disabled={renewMutation.isPending}
                  >
                    <RefreshCw size={16} color={colors.primary} />
                    <Text style={styles.ownerActionText}>Renew</Text>
                  </Pressable>
                ) : null}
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
                likeCount={reactionState.data?.likeCount ?? 0}
                dislikeCount={reactionState.data?.dislikeCount ?? 0}
                ownReaction={reactionState.data?.ownReaction ?? null}
              />
            </View>
          ) : null}

          {listing.status === "active" ? (
            <View style={styles.section}>
              <CommentThread category="listings" offeringId={listing.id} />
            </View>
          ) : null}

          {listing.status === "active" && similarListings.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Similar listings</Text>
              <View style={styles.similarList}>
                {similarListings.map((item) => {
                  const c = item.listing;
                  return (
                    <View key={c.id} style={styles.similarCardWrap}>
                      <ListingCard
                        item={{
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
                        }}
                      />
                      {item.explanation ? (
                        <Text style={styles.explanation}>{item.explanation}</Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {isOwnerView && listing.status === "draft" ? (
          needsPhoneNumber ? (
            <View style={styles.phonePromptWrap}>
              <PhoneNumberPrompt
                onSaved={(phoneNumber) => {
                  setNeedsPhoneNumber(false);
                  handlePublish(phoneNumber);
                }}
              />
              <Pressable
                style={styles.cancelPhoneBtn}
                onPress={() => setNeedsPhoneNumber(false)}
              >
                <Text style={styles.cancelPhoneText}>Cancel</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={styles.publishButton}
              onPress={() => handlePublish()}
              disabled={publishMutation.isPending}
            >
              <Send size={18} color={colors.surface} />
              <Text style={styles.publishButtonText}>
                {publishMutation.isPending ? "Publishing..." : "Publish listing"}
              </Text>
            </Pressable>
          )
        ) : null}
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

  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing[8] },
  body: { padding: spacing[4], gap: spacing[3] },
  titleRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing[2] },
  title: {
    flex: 1,
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: colors.text,
    lineHeight: typography.cardHeading * typography.lineHeightTight,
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
  similarList: { gap: spacing[3] },
  similarCardWrap: { gap: spacing[1] },
  explanation: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    lineHeight: 18,
    paddingHorizontal: spacing[1],
  },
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
    lineHeight: typography.body * typography.lineHeightRelaxed,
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
  publishButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: spacing[3],
    backgroundColor: colors.primary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  publishButtonText: {
    fontSize: typography.body,
    color: colors.surface,
    fontWeight: "700",
  },
  phonePromptWrap: {
    padding: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cancelPhoneBtn: {
    alignSelf: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    marginTop: spacing[2],
  },
  cancelPhoneText: {
    fontSize: typography.bodySm,
    color: colors.textSecondary,
    fontWeight: "600",
  },
  ownerActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  ownerActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  ownerActionText: {
    fontSize: typography.bodySm,
    color: colors.text,
    fontWeight: "600",
  },
  featureBtn: {
    borderColor: colors.copper,
    backgroundColor: colors.secondaryLight,
  },
});