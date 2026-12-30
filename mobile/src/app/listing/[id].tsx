import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, typography, radius, shadows } from "@/styles/tokens";
import { useRecommendations } from "@/lib/query/hooks/use-recommendations";
import { useBehaviouralTracking } from "@/lib/query/hooks/use-behavioural-tracking";
import { ListingCard } from "@/components/composite/listing-card";
import { ListingPrice } from "@/components/primitives/listing-price";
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
  Heart,
  Share2,
  Flag,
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
import {
  MediaGallery,
  type MediaItem,
} from "@/components/composite/media-gallery";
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
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const session = useSessionRestore();
  const isSignedIn = session.state === "authenticated";
  const {
    data: listing,
    isLoading,
    isError,
    error,
    refetch,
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

  const isOwnerView =
    listing.status !== undefined && listing.status !== "active";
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
  const sellerPhone = listing.seller?.phone_number ?? null;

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
      >
        <MediaGallery items={mediaItems} listingTitle={listing.title} />

        <View style={styles.body}>
          {/* ── Title + Featured badge ── */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{listing.title}</Text>
            {listing.is_featured ? (
              <View style={styles.featuredBadge}>
                <Star size={12} color={colors.copper} fill={colors.copper} />
                <Text style={styles.featuredText}>Featured</Text>
              </View>
            ) : null}
          </View>

          {/* ── Status badge (owner) ── */}
          {statusLabel && isOwnerView ? (
            <View style={styles.statusBadge}>
              <Clock size={14} color={colors.copper} />
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          ) : null}

          {listing.status === "rejected" ||
          listing.status === "corrections_requested" ? (
            <ModerationOutcome listingId={listing.id} status={listing.status} />
          ) : null}

          {/* ── Price ── */}
          <ListingPrice
            price={listing.price ?? null}
            priceType={priceType as "fixed" | "quote"}
            priceUnit={listing.price_unit}
            style={styles.priceText}
          />

          {/* ── Meta info ── */}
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

          {listing.quantity_available !== null &&
          listing.quantity_available !== undefined ? (
            <View style={styles.metaRow}>
              <Package size={16} color={colors.secondary} />
              <Text style={styles.metaText}>
                {listing.quantity_available} {listing.quantity_unit ?? "units"}{" "}
                available
              </Text>
            </View>
          ) : null}

          {listing.condition && listing.condition !== "not_applicable" ? (
            <View style={styles.metaRow}>
              <Tag size={16} color={colors.secondary} />
              <Text style={styles.metaText}>
                Condition:{" "}
                {listing.condition.charAt(0).toUpperCase() +
                  listing.condition.slice(1)}
              </Text>
            </View>
          ) : null}

          {/* ── Description ── */}
          {listing.description ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{listing.description}</Text>
            </View>
          ) : null}

          {/* ── Seller section (reorganized) ── */}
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
                    {(listing.seller.account_type ?? "seller").replace(
                      /_/g,
                      " ",
                    )}
                  </Text>
                  {sellerPhone ? (
                    <Text style={styles.sellerPhone}>{sellerPhone}</Text>
                  ) : null}
                </View>
                <BadgeCheck size={20} color={colors.secondary} />
              </View>

              {/* ── Contact seller buttons ── */}
              {!isOwnerView &&
              listing.status === "active" &&
              hasContactChannel ? (
                <View style={styles.contactRow}>
                  {telephoneEnabled ? (
                    <Pressable
                      style={styles.contactBtn}
                      onPress={() => handleContact("telephone")}
                      disabled={contactMutation.isPending}
                    >
                      <Phone size={16} color={colors.ink} />
                      <Text style={styles.contactBtnText}>Call</Text>
                    </Pressable>
                  ) : null}
                  {whatsappEnabled ? (
                    <Pressable
                      style={[styles.contactBtn, styles.whatsappBtn]}
                      onPress={() => handleContact("whatsapp")}
                      disabled={contactMutation.isPending}
                    >
                      <MessageCircle size={16} color={colors.ink} />
                      <Text style={styles.contactBtnText}>WhatsApp</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {/* ── Safety tip ── */}
              <View style={styles.safetyTip}>
                <Text style={styles.safetyText}>
                  Meet in a safe public place. Verify the product before paying.
                </Text>
              </View>
            </View>
          ) : null}

          {/* ── Owner actions (small pills, in-content) ── */}
          {isOwnerView && listing.status === "active" ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Listing actions</Text>
              <View style={styles.ownerActionsRow}>
                <Pressable
                  style={styles.miniPill}
                  onPress={() => handleOwnerAction(pauseMutation, "Pause")}
                  disabled={pauseMutation.isPending}
                >
                  <Pause size={14} color={colors.warningText} />
                  <Text style={styles.miniPillText}>Pause</Text>
                </Pressable>
                <Pressable
                  style={styles.miniPill}
                  onPress={() =>
                    handleOwnerAction(markSoldMutation, "Mark Sold")
                  }
                  disabled={markSoldMutation.isPending}
                >
                  <CheckCircle size={14} color={colors.successText} />
                  <Text style={styles.miniPillText}>Mark Sold</Text>
                </Pressable>
                <Pressable
                  style={styles.miniPill}
                  onPress={() => handleOwnerAction(renewMutation, "Renew")}
                  disabled={renewMutation.isPending}
                >
                  <RefreshCw size={14} color={colors.primary} />
                  <Text style={styles.miniPillText}>Renew</Text>
                </Pressable>
                {!listing.is_featured ? (
                  <Pressable
                    style={[styles.miniPill, styles.featurePill]}
                    onPress={handleFeature}
                    disabled={featureMutation.isPending}
                  >
                    <Sparkles size={14} color={colors.copper} />
                    <Text
                      style={[styles.miniPillText, { color: colors.copper }]}
                    >
                      {featureMutation.isPending ? "..." : "Feature"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          ) : null}

          {isOwnerView && listing.status === "paused" ? (
            <View style={styles.section}>
              <Pressable
                style={styles.miniPill}
                onPress={() =>
                  handleOwnerAction(reactivateMutation, "Reactivate")
                }
                disabled={reactivateMutation.isPending}
              >
                <Play size={14} color={colors.successText} />
                <Text style={styles.miniPillText}>Reactivate</Text>
              </Pressable>
            </View>
          ) : null}

          {isOwnerView && listing.status === "expired" ? (
            <View style={styles.section}>
              <Pressable
                style={styles.miniPill}
                onPress={() => handleOwnerAction(renewMutation, "Renew")}
                disabled={renewMutation.isPending}
              >
                <RefreshCw size={14} color={colors.primary} />
                <Text style={styles.miniPillText}>Renew</Text>
              </Pressable>
            </View>
          ) : null}

          {/* ── Interaction bar (like / dislike / comment / share) ── */}
          {listing.status === "active" ? (
            <View style={styles.interactionBar}>
              <ReactionBar
                category="listings"
                offeringId={listing.id}
                likeCount={reactionState.data?.likeCount ?? 0}
                dislikeCount={reactionState.data?.dislikeCount ?? 0}
                ownReaction={reactionState.data?.ownReaction ?? null}
              />
              <Pressable
                style={[styles.interactionBtn, showComments && styles.interactionBtnActive]}
                onPress={() => setShowComments((v) => !v)}
              >
                <MessageCircle
                  size={18}
                  color={showComments ? colors.citron : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.interactionLabel,
                    showComments && styles.interactionLabelActive,
                  ]}
                >
                  Comment
                </Text>
              </Pressable>
              <Pressable style={styles.interactionBtn} onPress={handleShare}>
                <Share2 size={18} color={colors.textSecondary} />
                <Text style={styles.interactionLabel}>Share</Text>
              </Pressable>
            </View>
          ) : null}

          {/* ── Comments (collapsible — only open on comment icon click) ── */}
          {showComments && listing.status === "active" ? (
            <View style={styles.section}>
              <CommentThread category="listings" offeringId={listing.id} />
            </View>
          ) : null}

          {/* ── Similar listings ── */}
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

      {/* ── Footer: organized action bar ── */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[3] }]}>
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
              <Send size={16} color={colors.surface} />
              <Text style={styles.publishButtonText}>
                {publishMutation.isPending
                  ? "Publishing..."
                  : "Publish listing"}
              </Text>
            </Pressable>
          )
        ) : (
          <View style={styles.footerActions}>
            {/* Secondary actions (small icon buttons) */}
            <View style={styles.footerSecondary}>
              {!isOwnerView ? (
                <Pressable
                  style={[styles.iconBtn, isFavorited && styles.iconBtnActive]}
                  onPress={handleSave}
                  disabled={toggleFavorite.isPending}
                >
                  <Heart
                    size={18}
                    color={isFavorited ? colors.error : colors.textSecondary}
                    fill={isFavorited ? colors.error : "none"}
                  />
                </Pressable>
              ) : null}
              <Pressable style={styles.iconBtn} onPress={handleShare}>
                <Share2 size={18} color={colors.textSecondary} />
              </Pressable>
              {isSignedIn && !isOwnerView ? (
                <Pressable
                  style={styles.iconBtn}
                  onPress={() => router.push("/(auth)/sign-in")}
                >
                  <Flag size={18} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>

          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Page foundation
  container: {
    flex: 1,
    backgroundColor: colors.ivory,
  },
  center: {
    flex: 1,
    backgroundColor: colors.ivory,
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
    paddingTop: spacing[4],
    paddingBottom: spacing[5],
    gap: spacing[3],
  },

  // Listing heading
  titleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing[2],
    marginTop: spacing[1],
  },
  title: {
    flex: 1,
    fontSize: typography.sectionHeading,
    fontWeight: "800",
    color: colors.text,
    lineHeight: typography.sectionHeading * 1.22,
    letterSpacing: -0.45,
  },
  featuredBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.secondaryLight,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.copper + "55",
  },
  featuredText: {
    fontSize: typography.metadata,
    color: colors.copper,
    fontWeight: "700",
  },

  // Owner listing status
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.warningText + "30",
  },
  statusText: {
    fontSize: typography.metadata,
    color: colors.warningText,
    fontWeight: "700",
  },

  // Price emphasis
  priceText: {
    fontSize: 27,
    fontWeight: "800",
    color: colors.citron,
    letterSpacing: -0.7,
    marginTop: spacing[1],
    marginBottom: spacing[1],
  },

  // Listing attributes
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    minHeight: 42,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaText: {
    flex: 1,
    fontSize: typography.bodySm,
    color: colors.text,
    fontWeight: "500",
    lineHeight: 20,
  },

  // Content sections
  section: {
    marginTop: spacing[3],
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: typography.bodySm,
    fontWeight: "800",
    color: colors.citron,
    textTransform: "none",
    letterSpacing: 0.15,
  },
  description: {
    fontSize: typography.body,
    color: colors.text,
    lineHeight: typography.body * 1.65,
    letterSpacing: 0.05,
  },

  // Interaction bar (like / dislike / comment / share)
  interactionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    marginTop: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing[3],
  },
  interactionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
    minHeight: 40,
  },
  interactionBtnActive: {
    backgroundColor: colors.citron12,
  },
  interactionLabel: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  interactionLabelActive: {
    color: colors.citron,
  },

  // Seller profile card
  sellerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[3],
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sellerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.citron,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.secondaryLight,
  },
  sellerInitial: {
    fontSize: 21,
    fontWeight: "800",
    color: colors.ink,
  },
  sellerInfo: {
    flex: 1,
    gap: 3,
  },
  sellerName: {
    fontSize: typography.body,
    fontWeight: "700",
    color: colors.text,
  },
  sellerType: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    textTransform: "capitalize",
  },
  sellerPhone: {
    fontSize: typography.metadata,
    color: colors.citron,
    fontWeight: "700",
    marginTop: 2,
  },

  // Buyer safety note
  safetyTip: {
    backgroundColor: colors.secondaryLight,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    marginTop: spacing[1],
    borderLeftWidth: 3,
    borderLeftColor: colors.copper,
  },
  safetyText: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    lineHeight: 19,
    fontWeight: "500",
  },

  // In-content contact actions
  contactRow: {
    flexDirection: "row",
    gap: spacing[2],
    marginTop: spacing[2],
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
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    minHeight: 42,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  miniPillText: {
    fontSize: typography.metadata,
    color: colors.text,
    fontWeight: "700",
  },
  featurePill: {
    borderColor: colors.copper,
    backgroundColor: colors.secondaryLight,
  },

  // Similar listings
  similarList: { gap: spacing[3] },
  similarCardWrap: { gap: spacing[2] },
  explanation: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    lineHeight: 19,
    paddingHorizontal: spacing[1],
  },

  // Persistent bottom action area
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[3],
    ...shadows.sm,
  },
  footerActions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[2],
  },
  footerSecondary: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconBtnActive: {
    backgroundColor: colors.secondaryLight,
    borderColor: colors.copper,
  },
  footerPrimary: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: spacing[2],
  },
  contactBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.pill,
    backgroundColor: colors.citron,
    minHeight: 46,
  },
  whatsappBtn: { backgroundColor: colors.success },
  contactBtnText: {
    fontSize: typography.bodySm,
    fontWeight: "700",
    color: colors.ink,
  },

  // Publish action
  publishButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    minHeight: 50,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.citron,
    borderRadius: radius.pill,
  },
  publishButtonText: {
    fontSize: typography.body,
    color: colors.ink,
    fontWeight: "800",
  },
  phonePromptWrap: { padding: spacing[2] },
  cancelPhoneBtn: {
    alignSelf: "center",
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    marginTop: spacing[2],
  },
  cancelPhoneText: {
    fontSize: typography.bodySm,
    color: colors.textSecondary,
    fontWeight: "700",
  },
});
