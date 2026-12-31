import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Dimensions,
  Share,
  Alert,

} from "react-native";
import { useRouter } from "expo-router";
import { useState, useCallback, useMemo, memo, useRef } from "react";
import { useAuth } from "@clerk/expo";
import { spacing, radius, typography, shadows, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Star, MapPin, Heart, Share2, MessageCircle, ThumbsDown } from "lucide-react-native";
import { ListingPrice } from "@/components/primitives/listing-price";
import { SellerAvatar } from "@/components/primitives/seller-avatar";
import { TruncatedText } from "@/components/primitives/truncated-text";
import { useFavorites, useToggleFavorite } from "@/lib/query/hooks/use-interactions";
import { setOfferingReaction } from "@/services/interaction.service";
import { formatRelativeTime } from "@/lib/format-time";
import type { DiscoveryFeedItem } from "@/types/discovery-feed.types";
import type { ListingSummary } from "@/types/search.types";
import { MediaThumbnailGrid } from "@/components/composite/media-thumbnail-grid";
import { FullScreenImageViewer } from "@/components/composite/full-screen-image-viewer";
import type { MediaItem } from "@/components/composite/media-types";

interface ListingCardProps {
  item: DiscoveryFeedItem | ListingSummary;
  variant?: "default" | "compact";
  onPress?: () => void;
}

function isFeedItem(item: DiscoveryFeedItem | ListingSummary): item is DiscoveryFeedItem {
  return "listing_id" in item;
}

const SCREEN_WIDTH = Dimensions.get("window").width;


export const ListingCard = memo(function ListingCard({ item, variant = "default", onPress }: ListingCardProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const toggleFavorite = useToggleFavorite();
  const favoritesQuery = useFavorites();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  // Ref to track image index during swipe without triggering card re-renders.
  // The full-screen viewer is opaque — the card behind it doesn't need to
  // re-render on every swipe.  State is only updated on dismiss so the
  // thumbnail grid highlights the last-viewed image.
  const imageIndexRef = useRef(0);

  const [isDisliked, setIsDisliked] = useState(false);
  const [dislikeCount, setDislikeCount] = useState<number>(
    isFeedItem(item) ? (item.dislike_count ?? 0) : (item.dislike_count ?? 0),
  );
  const favoriteCount = isFeedItem(item) ? (item.favorite_count ?? 0) : (item.favorite_count ?? 0);
  const commentCount = isFeedItem(item) ? (item.comment_count ?? 0) : (item.comment_count ?? 0);

  const id = isFeedItem(item) ? item.listing_id : item.id;
  const title = item.title;
  const price = item.price;
  const priceUnit = item.price_unit;
  const primaryImage = item.primary_image_url;
  const countyName = isFeedItem(item) ? null : item.county_name;
  const locality = isFeedItem(item) ? null : item.locality;
  const isFeatured = isFeedItem(item) ? false : item.is_featured;
  const slug = isFeedItem(item) ? item.slug : item.slug;
  const description = item.description ?? null;
  const sellerName = item.seller_name ?? null;
  const sellerAvatarUrl = item.seller_avatar_url ?? null;
  const createdAt = item.created_at;

  const priceType = isFeedItem(item) ? (item.price_type ?? "fixed") : (item.price_type ?? "fixed");
  const locationText = locality ?? countyName;

  // Build images array — prefer explicit `images`, fall back to primary_image_url.
  // Filter out empty/null/whitespace URLs that can come from entity_media backfill
  // (migration 129 coalesces null listing_image.image_url to '').
  const images = useMemo(() => {
    const rawImages = item.images;
    const validRaw = rawImages?.filter((url): url is string => typeof url === "string" && url.trim().length > 0) ?? [];
    if (validRaw.length > 0) return validRaw;
    if (primaryImage && primaryImage.trim().length > 0) return [primaryImage];
    return [];
  }, [item.images, primaryImage]);

  const isFavorited = useMemo(() => {
    const favs = favoritesQuery.data;
    if (!favs || !Array.isArray(favs.items)) return false;
    return favs.items.some((f: { listing_id: string }) => f.listing_id === id);
  }, [favoritesQuery.data, id]);


  const relativeTime = formatRelativeTime(createdAt);


  const handleSave = useCallback(() => {
    if (!isSignedIn) {
      router.push("/(auth)/sign-in");
      return;
    }
    toggleFavorite.mutate(id);
  }, [isSignedIn, router, toggleFavorite, id]);

  const handleComment = useCallback(() => {
    onPress?.();
    router.push(`/listing/${id}`);
  }, [onPress, router, id]);

  const handleShare = useCallback(async () => {
    const url = `https://agrilink.ke/listings/${id}`;
    try {
      await Share.share({
        message: `${title} — ${url}`,
        url,
        title: "Agrilink Kenya",
      });
    } catch {
      Alert.alert("Sharing is not available on this device.");
    }
  }, [title, id]);

  const handleDislike = useCallback(async () => {
    if (!isSignedIn) {
      router.push("/(auth)/sign-in");
      return;
    }
    const nextReaction = isDisliked ? null : "dislike";
    // Optimistic toggle
    setIsDisliked(nextReaction === "dislike");
    setDislikeCount((c) => Math.max(0, c + (nextReaction === "dislike" ? 1 : -1)));
    const result = await setOfferingReaction("listings", id, { reaction: nextReaction });
    if (result.ok && result.data) {
      setIsDisliked(result.data.ownReaction === "dislike");
      setDislikeCount(result.data.dislikeCount ?? 0);
    } else {
      // Roll back on error
      setIsDisliked(isDisliked);
      setDislikeCount((c) => Math.max(0, c + (isDisliked ? 1 : -1)));
    }
  }, [isSignedIn, router, isDisliked, id]);

  // Convert image URLs to MediaItem[] for the thumbnail grid
  const mediaItems = useMemo<MediaItem[]>(
    () =>
      images.map((url, i) => ({
        id: `${id}-img-${i}`,
        url,
        mediaType: "image" as const,
        alt: title,
      })),
    [images, id, title],
  );

  const handleSelectThumbnail = useCallback((index: number) => {
    imageIndexRef.current = index;
    setActiveImageIndex(index);
  }, []);

  // During swipe: only update the ref — no state change, no card re-render.
  // The viewer is full-screen and opaque; the card behind it doesn't need to
  // re-render on every swipe.
  const handleImageIndexChange = useCallback((index: number) => {
    imageIndexRef.current = index;
  }, []);

  // On dismiss: sync state from ref so the thumbnail grid highlights the
  // last-viewed image.  This is the only time we re-render after a swipe.
  const handleImageDismiss = useCallback(() => {
    setActiveImageIndex(imageIndexRef.current);
  }, []);

  const navigateToDetail = useCallback(() => {
    onPress?.();
    router.push(`/listing/${id}`);
  }, [onPress, router, id]);

  const cardStyle =
    variant === "compact"
      ? StyleSheet.flatten([styles.card, styles.compact])
      : styles.card;

  const hasMultipleImages = images.length > 1;

  return (
    <>
      <View style={cardStyle}>
        {/* Header — poster info + price */}
        <Pressable style={styles.header} onPress={navigateToDetail}>
          <View style={styles.posterLeft}>
            <SellerAvatar
              profileImageUrl={sellerAvatarUrl}
              name={sellerName ?? "Seller"}
              size={28}
            />
            <View style={styles.posterText}>
              <Text style={styles.sellerName} numberOfLines={1}>{sellerName ?? "Unknown seller"}</Text>
              <Text style={styles.timestamp}>{relativeTime}</Text>
            </View>
          </View>
          <ListingPrice
            price={price}
            priceType={priceType}
            priceUnit={priceUnit}
            style={styles.headerPrice}
          />
        </Pressable>

        {/* Content — title + description */}
        <Pressable style={styles.content} onPress={navigateToDetail}>
          <Text style={styles.title} numberOfLines={2}>{title}</Text>
          {description ? (
            <TruncatedText
              text={description}
              lineLimit={2}
              onSeeMore={navigateToDetail}
              style={styles.description}
              seeMoreStyle={styles.seeMore}
              wrapStyle={styles.descriptionWrap}
            />
          ) : null}
        </Pressable>

        {/* Main image + thumbnail grid (not carousel) */}
        {images.length > 0 ? (
          <>
            <View style={styles.imageContainer}>
              <FullScreenImageViewer
                images={images}
                activeIndex={activeImageIndex}
                onIndexChange={handleImageIndexChange}
                onDismiss={handleImageDismiss}
                width={SCREEN_WIDTH}
                variant="card"
                alt={title}
              />
              {isFeatured ? (
                <View style={styles.featuredBadge}>
                  <Star size={10} color={colors.ink} />
                  <Text style={styles.featuredText}>Featured</Text>
                </View>
              ) : null}
            </View>
            {hasMultipleImages ? (
              <MediaThumbnailGrid
                items={mediaItems}
                activeIndex={activeImageIndex}
                onSelect={handleSelectThumbnail}
              />
            ) : null}
          </>
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.imagePlaceholderText}>A</Text>
          </View>
        )}

        {/* Footer — location + interaction bar */}
        <View style={styles.footer}>
          {locationText ? (
            <View style={styles.locationRow}>
              <MapPin size={12} color={colors.textSecondary} />
              <Text style={styles.location} numberOfLines={1}>{locationText}</Text>
            </View>
          ) : (
            <View />
          )}
          <View style={styles.actions}>
            <Pressable
              style={styles.iconBtn}
              onPress={handleSave}
              disabled={toggleFavorite.isPending}
              hitSlop={8}
            >
              <View style={styles.iconWithCount}>
                <Heart
                  size={16}
                  color={isFavorited ? colors.error : colors.textSecondary}
                  fill={isFavorited ? colors.error : "none"}
                />
                {favoriteCount > 0 ? (
                  <Text style={styles.countBadge}>{favoriteCount > 999 ? "999+" : favoriteCount}</Text>
                ) : null}
              </View>
            </Pressable>
            <Pressable
              style={styles.iconBtn}
              onPress={handleComment}
              hitSlop={8}
            >
              <View style={styles.iconWithCount}>
                <MessageCircle size={16} color={colors.textSecondary} />
                {commentCount > 0 ? (
                  <Text style={styles.countBadge}>{commentCount > 999 ? "999+" : commentCount}</Text>
                ) : null}
              </View>
            </Pressable>
            <Pressable
              style={styles.iconBtn}
              onPress={handleShare}
              hitSlop={8}
            >
              <Share2 size={16} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              style={styles.iconBtn}
              onPress={handleDislike}
              hitSlop={8}
            >
              <View style={styles.iconWithCount}>
                <ThumbsDown
                  size={16}
                  color={colors.textSecondary}
                  fill={isDisliked ? colors.textSecondary : "none"}
                />
                {dislikeCount > 0 ? (
                  <Text style={styles.countBadge}>{dislikeCount > 999 ? "999+" : dislikeCount}</Text>
                ) : null}
              </View>
            </Pressable>
          </View>
        </View>
      </View>

    </>
  );
}, (prev, next) => {
  // Shallow-compare by reference: TanStack Query returns stable references
  // for the same data, so this prevents re-renders when parent re-renders
  // but the item hasn't changed.
  return prev.item === next.item && prev.variant === next.variant && prev.onPress === next.onPress;
});

const createStyles = (c: ColorTokens) => StyleSheet.create({
  card: {
    backgroundColor: c.cardDark,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.bone09,
    overflow: "hidden",
    ...shadows.sm,
  },
  compact: {
    flexDirection: "row",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
  },
  posterLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    flexShrink: 1,
  },
  posterText: {
    flexDirection: "column",
    gap: 1,
    flexShrink: 1,
  },

  sellerName: {
    fontSize: 12,
    fontWeight: "600",
    color: c.bone,
    flexShrink: 1,
  },
  timestamp: {
    fontSize: 10,
    color: c.bone48,
  },
  headerPrice: {
    fontSize: 12,
    fontWeight: "700",
    color: c.citron,
    flexShrink: 0,
  },
  content: {
    padding: spacing[3],
    gap: spacing[1],
  },
  title: {
    fontSize: typography.body,
    fontWeight: "600",
    color: c.bone,
    lineHeight: typography.body * typography.lineHeightTight,
  },
  descriptionWrap: {
    gap: 2,
    marginTop: spacing[1],
  },
  description: {
    fontSize: typography.metadata,
    color: c.bone48,
    lineHeight: typography.metadata * typography.lineHeightNormal,
  },
  seeMore: {
    fontSize: typography.metadata,
    color: c.citron,
    fontWeight: "500",
    alignSelf: "flex-start",
  },
  imageContainer: {
    width: "100%" as unknown as number,
  },
  image: {
    width: "100%" as unknown as number,
    aspectRatio: 4 / 3,
    backgroundColor: c.canopy,
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  imagePlaceholderText: {
    fontSize: 32,
    fontWeight: "700",
    color: c.citron,
    opacity: 0.3,
  },
  featuredBadge: {
    position: "absolute",
    top: spacing[2],
    left: spacing[2],
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: c.citron,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  featuredText: {
    fontSize: 10,
    fontWeight: "600",
    color: c.ink,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderTopWidth: 1,
    borderTopColor: c.bone09,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flexShrink: 1,
  },
  location: {
    fontSize: typography.metadata,
    color: c.bone48,
    flexShrink: 1,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    flexShrink: 0,
  },
  iconBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWithCount: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  countBadge: {
    fontSize: 11,
    fontWeight: "500",
    color: c.bone48,
    lineHeight: 14,
  },

});