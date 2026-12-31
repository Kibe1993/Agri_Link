import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUser } from "@clerk/expo";
import { spacing, typography, radius, shadows, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { useRecommendations } from "@/lib/query/hooks/use-recommendations";
import { useBehaviouralTracking } from "@/lib/query/hooks/use-behavioural-tracking";
import { useMyProfile } from "@/lib/query/hooks/use-profile";
import { isAdminRole } from "@/lib/clerk/onboarding-gate";
import { ListingCard } from "@/components/composite/listing-card";
import { ListingPrice } from "@/components/primitives/listing-price";
import { SellerAvatar } from "@/components/primitives/seller-avatar";
import {
  MapPin,
  Tag,
  Package,
  Wrench,
  Building2,
  Star,
  Clock,
  Send,
  RefreshCw,
  Pause,
  CheckCircle,
  Play,
  Sparkles,
  Heart,
  Share2,
  Phone,
  MessageCircle,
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
import {
  useToggleFavorite,
  useFavorites,
} from "@/lib/query/hooks/use-interactions";
import { useContactSeller } from "@/lib/query/hooks/use-contact";
import { openDialer, openWhatsApp } from "@/lib/device/contact-launcher";
import { formatRelativeTime } from "@/lib/format-time";
import {
  ListingMediaGallery,
} from "@/components/composite/listing-media-gallery";
import { type MediaItem } from "@/components/composite/media-types";
import { PhoneNumberPrompt } from "@/components/phone-number-prompt";
import { ModerationOutcome } from "@/components/create/moderation-outcome";
import { ReactionBar } from "@/components/listing/reaction-bar";
import { CommentThread } from "@/components/composite/comment-thread";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/primitives/states";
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
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const session = useSessionRestore();
  const isSignedIn = session.state === "authenticated";
  const { user } = useUser();
  const userId = user?.id ?? null;
  const { data: myProfile } = useMyProfile(userId);
  const {
    data: listing,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useListing(id ?? "");
  const publishMutation = usePublishListing();
  const renewMutation = useRenewListing();
  const pauseMutation = usePauseListing();
  const markSoldMutation = useMarkListingSold();
  const reactivateMutation = useReactivateListing();
  const featureMutation = useInitiatePayment();
  const toggleFavorite = useToggleFavorite();
  const favoritesQuery = useFavorites();
  const contactMutation = useContactSeller();

  const { trackListingView } = useBehaviouralTracking();
  const reactionState = useOfferingReactionState("listings", id ?? "");
  const [needsPhoneNumber, setNeedsPhoneNumber] = useState(false);
  const [showComments, setShowComments] = useState(false);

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

  const isFavorited = useCallback(() => {
    const favs = favoritesQuery.data;
    if (!favs || !Array.isArray(favs.items)) return false;
    return favs.items.some(
      (f: { listing_id: string }) => f.listing_id === listing?.id,
    );
  }, [favoritesQuery.data, listing?.id])();

  const handleOwnerAction = useCallback(
    (
      mutation: {
        mutate: (
          id: string,
          handlers?: { onSuccess?: () => void; onError?: (e: Error) => void },
        ) => void;
      },
      label: string,
    ) => {
      if (!listing) return;
      Alert.alert(
        label,
        `Are you sure you want to ${label.toLowerCase()} this listing?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: label,
            onPress: () =>
              mutation.mutate(listing.id, {
                onSuccess: () => {
                  Alert.alert(
                    "Done",
                    `Listing ${label.toLowerCase()}d successfully.`,
                  );
                  refetch();
                },
                onError: (err: Error) => Alert.alert("Failed", err.message),
              }),
          },
        ],
      );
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
              Alert.alert(
                "Published",
                result.message ?? "Your listing is now live.",
                [{ text: "OK", onPress: () => refetch() }],
              );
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
                    result.customerMessage ??
                      "Check your phone for the M-Pesa prompt.",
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

  const handleSave = useCallback(() => {
    if (!isSignedIn) {
      router.push("/(auth)/sign-in");
      return;
    }
    toggleFavorite.mutate(listing?.id ?? "");
  }, [isSignedIn, router, toggleFavorite, listing?.id]);

  const handleShare = useCallback(async () => {
    if (!listing) return;
    const url = `https://agrilink.ke/listings/${listing.id}`;
    const { Share } = await import("react-native");
    try {
      await Share.share({
        message: `${listing.title} — ${url}`,
        url,
        title: "Agrilink Kenya",
      });
    } catch {
      Alert.alert(
        "Unable to share",
        "Sharing is not available on this device.",
      );
    }
  }, [listing]);

  const handleContact = useCallback(
    async (method: "telephone" | "whatsapp") => {
      if (!listing) return;
      contactMutation.mutate({ listingId: listing.id, contactMethod: method });
      const phone = listing.seller?.phone_number ?? null;
      if (!phone) {
        Alert.alert(
          "Contact recorded",
          "The seller will be notified of your interest. Phone number is not available for direct dialing.",
        );
        return;
      }
      if (method === "telephone") {
        const opened = await openDialer(phone);
        if (!opened)
          Alert.alert("Unable to open dialer", `Call the seller at ${phone}`);
      } else {
        const opened = await openWhatsApp(phone);
        if (!opened)
          Alert.alert(
            "Unable to open WhatsApp",
            `Message the seller at ${phone}`,
          );
      }
    },
    [contactMutation, listing],
  );

  const mediaItems = useMemo<MediaItem[]>(() => {
    if (!listing?.listing_image) return [];
    return [...listing.listing_image]
      .sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.display_order - b.display_order;
      })
      .filter((img) => img.image_url)
      .map((img) => {
        const url = img.image_url as string;
        const isVideo = /\.(mp4|webm|mov|m4v|avi|mkv)(\?|$)/i.test(url);
        return {
          id: img.id,
          url,
          thumbnailUrl: img.thumbnail_url,
          alt: listing.title,
          mediaType: isVideo ? ("video" as const) : ("image" as const),
        };
      });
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
        <EmptyState
          title="Listing not found"
          message="This listing may have been removed."
        />
      </View>
    );
  }

  // Ownership + admin determination (replaces broken isOwnerView = status !== "active").
  // isOwner: signed-in user's profile id matches the listing's seller id.
  // isAdmin: Clerk publicMetadata.role is admin/super_admin (verified server-side too).
  const isOwner = !!listing?.seller && !!myProfile && listing.seller.id === myProfile.id;
  const isAdmin = isAdminRole(session.role);
  const canManage = isOwner || isAdmin;
  const statusLabel = listing.status
    ? (STATUS_LABELS[listing.status] ?? listing.status)
    : null;
  const CategoryIcon = listing.category
    ? (CATEGORY_ICONS[listing.category.slug] ?? Tag)
    : Tag;
  const sellerName = listing.seller?.full_name ?? "Seller";
  const locationText = [listing.location?.name, listing.geo_entity?.name]
    .filter(Boolean)
    .join(", ");

  const similarListings = recommendationsQuery.data?.recommendations ?? [];

  // Contact preferences — default to enabled when not set
  const telephoneEnabled = listing.contact_preferences?.telephone ?? true;
  const whatsappEnabled = listing.contact_preferences?.whatsapp ?? true;
  const hasContactChannel = telephoneEnabled || whatsappEnabled;


  // Price type
  const priceType =
    (listing as { price_type?: string | null }).price_type ?? "fixed";

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isFetching}
            onRefresh={() => { void refetch(); }}
            colors={[colors.citron]}
            tintColor={colors.citron}
          />
        }
      >
        <View style={styles.body}>
          {/* ── 1. TopRow: seller identity (left) + price (right) ── */}
          <View style={styles.topRow}>
            <View style={styles.topRowLeft}>
              <SellerAvatar
                profileImageUrl={listing.seller?.profile_image_url ?? null}
                name={sellerName}
                size={36}
              />
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{sellerName}</Text>
                <Text style={styles.sellerTime}>
                  {formatRelativeTime(listing.created_at)}
                </Text>
              </View>
            </View>
            <ListingPrice
              price={listing.price ?? null}
              priceType={priceType as "fixed" | "quote"}
              priceUnit={listing.price_unit}
              style={styles.priceText}
            />
          </View>

          {/* ── 2. TitleBlock: bold title (Playfair) + featured/status badges ── */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{listing.title}</Text>
            {listing.is_featured ? (
              <View style={styles.featuredBadge}>
                <Star size={11} color={colors.copper} fill={colors.copper} />
                <Text style={styles.featuredText}>Featured</Text>
              </View>
            ) : null}
          </View>

          {statusLabel && canManage ? (
            <View style={styles.statusBadge}>
              <Clock size={12} color={colors.copper} />
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          ) : null}

          {listing.status === "rejected" ||
          listing.status === "corrections_requested" ? (
            <ModerationOutcome listingId={listing.id} status={listing.status} />
          ) : null}

          {/* ── 3. DescriptionBlock: gray body text (Poppins) ── */}
          {listing.description ? (
            <Text style={styles.description}>{listing.description}</Text>
          ) : null}

          {/* ── 4. MediaBlock: image with thin gray border ── */}
          {mediaItems.length > 0 ? (
            <View style={styles.mediaWrap}>
              <ListingMediaGallery items={mediaItems} listingTitle={listing.title} />
            </View>
          ) : null}

          {/* ── 5. BottomBar: location (left) + interaction icons (right) ── */}
          <View style={styles.bottomBar}>
            {locationText ? (
              <View style={styles.locationTag}>
                <MapPin size={12} color={colors.textSecondary} />
                <Text style={styles.locationText}>{locationText}</Text>
              </View>
            ) : (
              <View />
            )}
            {listing.status === "active" ? (
              <View style={styles.bottomBarIcons}>
                <Pressable
                  style={styles.bottomIconBtn}
                  onPress={handleSave}
                  disabled={toggleFavorite.isPending}
                  hitSlop={8}
                >
                  <Heart
                    size={18}
                    color={isFavorited ? colors.error : colors.textSecondary}
                    fill={isFavorited ? colors.error : "none"}
                  />
                </Pressable>
                <Pressable
                  style={styles.bottomIconBtn}
                  onPress={() => setShowComments((v) => !v)}
                  hitSlop={8}
                >
                  <MessageCircle
                    size={18}
                    color={showComments ? colors.citron : colors.textSecondary}
                  />
                </Pressable>
                <Pressable style={styles.bottomIconBtn} onPress={handleShare} hitSlop={8}>
                  <Share2 size={18} color={colors.textSecondary} />
                </Pressable>
                <ReactionBar
                  category="listings"
                  offeringId={listing.id}
                  likeCount={reactionState.data?.likeCount ?? 0}
                  dislikeCount={reactionState.data?.dislikeCount ?? 0}
                  ownReaction={reactionState.data?.ownReaction ?? null}

                />
              </View>
            ) : null}
          </View>

          {/* ── 6. InteractiveArea (all below image) ── */}

          {/* Compact meta — category / quantity / condition as inline metadata */}
          {(listing.category ||
            (listing.quantity_available !== null &&
              listing.quantity_available !== undefined) ||
            (listing.condition && listing.condition !== "not_applicable")) ? (
            <View style={styles.compactMeta}>
              {listing.category ? (
                <View style={styles.compactMetaItem}>
                  <CategoryIcon size={12} color={colors.textSecondary} />
                  <Text style={styles.compactMetaText}>{listing.category.name}</Text>
                </View>
              ) : null}
              {listing.quantity_available !== null &&
              listing.quantity_available !== undefined ? (
                <View style={styles.compactMetaItem}>
                  <Package size={12} color={colors.textSecondary} />
                  <Text style={styles.compactMetaText}>
                    {listing.quantity_available} {listing.quantity_unit ?? "units"}
                  </Text>
                </View>
              ) : null}
              {listing.condition && listing.condition !== "not_applicable" ? (
                <View style={styles.compactMetaItem}>
                  <Tag size={12} color={colors.textSecondary} />
                  <Text style={styles.compactMetaText}>
                    {listing.condition.charAt(0).toUpperCase() +
                      listing.condition.slice(1)}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Contact seller + safety tip */}
          {!isOwner &&
          listing.status === "active" &&
          hasContactChannel ? (
            <View style={styles.section}>
              <View style={styles.contactRow}>
                {telephoneEnabled ? (
                  <Pressable
                    style={styles.contactBtn}
                    onPress={() => handleContact("telephone")}
                    disabled={contactMutation.isPending}
                  >
                    <Phone size={15} color={colors.ink} />
                    <Text style={styles.contactBtnText}>Call</Text>
                  </Pressable>
                ) : null}
                {whatsappEnabled ? (
                  <Pressable
                    style={[styles.contactBtn, styles.whatsappBtn]}
                    onPress={() => handleContact("whatsapp")}
                    disabled={contactMutation.isPending}
                  >
                    <MessageCircle size={15} color={colors.ink} />
                    <Text style={styles.contactBtnText}>WhatsApp</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.safetyTip}>
                <Text style={styles.safetyText}>
                  Meet in a safe public place. Verify the product before paying.
                </Text>
              </View>
            </View>
          ) : null}

          {/* Owner actions (below image) */}
          {canManage && listing.status === "active" ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Listing actions</Text>
              <View style={styles.ownerActionsRow}>
                <Pressable
                  style={styles.miniPill}
                  onPress={() => handleOwnerAction(pauseMutation, "Pause")}
                  disabled={pauseMutation.isPending}
                >
                  <Pause size={13} color={colors.warningText} />
                  <Text style={styles.miniPillText}>Pause</Text>
                </Pressable>
                <Pressable
                  style={styles.miniPill}
                  onPress={() =>
                    handleOwnerAction(markSoldMutation, "Mark Sold")
                  }
                  disabled={markSoldMutation.isPending}
                >
                  <CheckCircle size={13} color={colors.successText} />
                  <Text style={styles.miniPillText}>Mark Sold</Text>
                </Pressable>
                <Pressable
                  style={styles.miniPill}
                  onPress={() => handleOwnerAction(renewMutation, "Renew")}
                  disabled={renewMutation.isPending}
                >
                  <RefreshCw size={13} color={colors.primary} />
                  <Text style={styles.miniPillText}>Renew</Text>
                </Pressable>
                {!listing.is_featured ? (
                  <Pressable
                    style={[styles.miniPill, styles.featurePill]}
                    onPress={handleFeature}
                    disabled={featureMutation.isPending}
                  >
                    <Sparkles size={13} color={colors.copper} />
                    <Text style={[styles.miniPillText, { color: colors.copper }]}>
                      {featureMutation.isPending ? "..." : "Feature"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {canManage && listing.status === "paused" ? (
            <View style={styles.section}>
              <Pressable
                style={styles.miniPill}
                onPress={() =>
                  handleOwnerAction(reactivateMutation, "Reactivate")
                }
                disabled={reactivateMutation.isPending}
              >
                <Play size={13} color={colors.successText} />
                <Text style={styles.miniPillText}>Reactivate</Text>
              </Pressable>
            </View>
          ) : null}

          {canManage && listing.status === "expired" ? (
            <View style={styles.section}>
              <Pressable
                style={styles.miniPill}
                onPress={() => handleOwnerAction(renewMutation, "Renew")}
                disabled={renewMutation.isPending}
              >
                <RefreshCw size={13} color={colors.primary} />
                <Text style={styles.miniPillText}>Renew</Text>
              </Pressable>
            </View>
          ) : null}

          {/* Comments (collapsible — toggled from BottomBar comment icon) */}
          {showComments && listing.status === "active" ? (
            <View style={styles.section}>
              <CommentThread category="listings" offeringId={listing.id} />
            </View>
          ) : null}

          {/* Similar listings */}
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
                        }}
                      />
                      {item.explanation ? (
                        <Text style={styles.explanation}>
                          {item.explanation}
                        </Text>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Footer: publish action for draft owner ── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[3] }]}>
        {isOwner && listing.status === "draft" ? (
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
              <Send size={15} color={colors.surface} />
              <Text style={styles.publishButtonText}>
                {publishMutation.isPending
                  ? "Publishing..."
                  : "Publish listing"}
              </Text>
            </Pressable>
          )
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  // Page foundation
  container: {
    flex: 1,
    backgroundColor: c.ivory,
  },
  center: {
    flex: 1,
    backgroundColor: c.ivory,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing[5],
  },
  scroll: { flex: 1 },
  scrollContent: {
    paddingBottom: spacing[6],
  },
  body: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[5],
    gap: spacing[2],
  },

  // ── 1. TopRow: seller identity (left) + price (right) ──
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[2],
  },
  topRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    flex: 1,
  },

  sellerInfo: {
    gap: 1,
  },
  sellerName: {
    fontSize: typography.listingMeta,
    fontWeight: "600",
    color: c.text,
    fontFamily: typography.fontFamily.semibold,
  },
  sellerTime: {
    fontSize: typography.listingMeta - 1,
    color: c.textSecondary,
    fontFamily: typography.fontFamily.regular,
  },

  // ── 2. TitleBlock ──
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[2],
    marginTop: spacing[1],
  },
  title: {
    flex: 1,
    fontSize: typography.listingTitle,
    fontWeight: "700",
    color: c.text,
    fontFamily: typography.fontFamily.serif,
    lineHeight: typography.listingTitle * 1.25,
    letterSpacing: -0.2,
  },
  featuredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: c.secondaryLight,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.copper + "55",
  },
  featuredText: {
    fontSize: typography.listingMeta - 1,
    color: c.copper,
    fontWeight: "700",
    fontFamily: typography.fontFamily.semibold,
  },

  // Owner listing status
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: c.warningBg,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: c.warningText + "30",
  },
  statusText: {
    fontSize: typography.listingMeta - 1,
    color: c.warningText,
    fontWeight: "700",
    fontFamily: typography.fontFamily.semibold,
  },

  // ── 3. DescriptionBlock ──
  description: {
    fontSize: typography.listingBody,
    color: c.textSecondary,
    lineHeight: typography.listingBody * 1.5,
    fontFamily: typography.fontFamily.regular,
  },

  // ── 4. MediaBlock ──
  mediaWrap: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    overflow: "hidden",
    marginTop: spacing[1],
  },

  // ── 5. BottomBar: location (left) + interaction icons (right) ──
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  locationTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  locationText: {
    fontSize: typography.listingMeta,
    color: c.textSecondary,
    fontFamily: typography.fontFamily.regular,
  },
  bottomBarIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
  },
  bottomIconBtn: {
    padding: spacing[1],
    borderRadius: radius.pill,
  },

  // ── 6. InteractiveArea ──

  // Compact meta (category / quantity / condition as inline metadata)
  compactMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
    paddingVertical: spacing[1],
  },
  compactMetaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    backgroundColor: c.secondaryLight,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
  },
  compactMetaText: {
    fontSize: typography.listingMeta,
    color: c.textSecondary,
    fontFamily: typography.fontFamily.regular,
  },

  // Content sections
  section: {
    marginTop: spacing[2],
    gap: spacing[2],
    padding: spacing[3],
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: typography.listingMeta,
    fontWeight: "700",
    color: c.citron,
    textTransform: "none",
    letterSpacing: 0.1,
    fontFamily: typography.fontFamily.semibold,
  },

  // Buyer safety note
  safetyTip: {
    backgroundColor: c.secondaryLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    borderLeftWidth: 3,
    borderLeftColor: c.copper,
  },
  safetyText: {
    fontSize: typography.listingMeta,
    color: c.textSecondary,
    lineHeight: 17,
    fontWeight: "500",
    fontFamily: typography.fontFamily.regular,
  },

  // In-content contact actions
  contactRow: {
    flexDirection: "row",
    gap: spacing[2],
  },

  // Owner actions
  ownerActionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  miniPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    minHeight: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  miniPillText: {
    fontSize: typography.listingMeta,
    color: c.text,
    fontWeight: "700",
    fontFamily: typography.fontFamily.semibold,
  },
  featurePill: {
    borderColor: c.copper,
    backgroundColor: c.secondaryLight,
  },

  // Similar listings
  similarList: { gap: spacing[3] },
  similarCardWrap: { gap: spacing[2] },
  explanation: {
    fontSize: typography.listingMeta,
    color: c.textSecondary,
    lineHeight: 17,
    paddingHorizontal: spacing[1],
    fontFamily: typography.fontFamily.regular,
  },

  // Persistent bottom footer (publish action for draft owner)
  footer: {
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.surface,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[3],
    ...shadows.sm,
  },

  // Contact buttons
  contactBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    backgroundColor: c.citron,
    minHeight: 42,
  },
  whatsappBtn: { backgroundColor: c.success },
  contactBtnText: {
    fontSize: typography.listingMeta,
    fontWeight: "700",
    color: c.ink,
    fontFamily: typography.fontFamily.semibold,
  },

  // Publish action
  publishButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    minHeight: 46,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    backgroundColor: c.citron,
    borderRadius: radius.pill,
  },
  publishButtonText: {
    fontSize: typography.listingBody,
    color: c.ink,
    fontWeight: "700",
    fontFamily: typography.fontFamily.semibold,
  },
  phonePromptWrap: { padding: spacing[2] },
  cancelPhoneBtn: {
    alignSelf: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    marginTop: spacing[2],
  },
  cancelPhoneText: {
    fontSize: typography.listingMeta,
    color: c.textSecondary,
    fontWeight: "700",
    fontFamily: typography.fontFamily.semibold,
  },

  // Price emphasis (TopRow right)
  priceText: {
    fontSize: typography.listingPrice,
    fontWeight: "700",
    color: c.citron,
    letterSpacing: -0.3,
    fontFamily: typography.fontFamily.semibold,
  },
});
