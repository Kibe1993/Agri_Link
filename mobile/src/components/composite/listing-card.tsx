import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Image,
  ScrollView,
  Modal,
  Dimensions,
  Share,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useState, useCallback, useMemo } from "react";
import { useAuth } from "@clerk/expo";
import { spacing, radius, typography, shadows, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Star, MapPin, Heart, Share2, MessageCircle, ThumbsDown } from "lucide-react-native";
import { getThumbnailUrl, getGalleryImageUrl } from "@/lib/cloudinary/transforms";
import { ListingPrice } from "@/components/primitives/listing-price";
import { TruncatedText } from "@/components/primitives/truncated-text";
import { useFavorites, useToggleFavorite } from "@/lib/query/hooks/use-interactions";
import { setOfferingReaction } from "@/services/interaction.service";
import { formatRelativeTime } from "@/lib/format-time";
import type { DiscoveryFeedItem } from "@/types/discovery-feed.types";
import type { ListingSummary } from "@/types/search.types";

// Lazy-load expo-image (native module — requires dev build rebuild)
let ExpoImage: typeof import("expo-image").Image | null = null;
try {
  ExpoImage = require("expo-image").Image;
} catch {
  ExpoImage = null;
}

interface ListingCardProps {
  item: DiscoveryFeedItem | ListingSummary;
  variant?: "default" | "compact";
  onPress?: () => void;
}

function isFeedItem(item: DiscoveryFeedItem | ListingSummary): item is DiscoveryFeedItem {
  return "listing_id" in item;
}

const SCREEN_WIDTH = Dimensions.get("window").width;

export function ListingCard({ item, variant = "default", onPress }: ListingCardProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { isSignedIn } = useAuth();
  const toggleFavorite = useToggleFavorite();
  const favoritesQuery = useFavorites();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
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

  // Build images array — prefer explicit `images`, fall back to primary_image_url
  const images = useMemo(() => {
    const rawImages = item.images;
    if (rawImages && rawImages.length > 0) return rawImages;
    if (primaryImage) return [primaryImage];
    return [];
  }, [item.images, primaryImage]);

  const isFavorited = useMemo(() => {
    const favs = favoritesQuery.data;
    if (!favs || !Array.isArray(favs.items)) return false;
    return favs.items.some((f: { listing_id: string }) => f.listing_id === id);
  }, [favoritesQuery.data, id]);

  const sellerInitial = sellerName?.charAt(0).toUpperCase() ?? "?";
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

  const handleImagePress = useCallback((index: number) => {
    setPreviewIndex(index);
    setPreviewVisible(true);
  }, []);

  const handleScroll = useCallback((event: { nativeEvent: { contentOffset: { x: number } } }) => {
    const offset = event.nativeEvent.contentOffset.x;
    const index = Math.round(offset / SCREEN_WIDTH);
    setActiveImageIndex(Math.min(Math.max(0, index), images.length - 1));
  }, [images.length]);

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
            {sellerAvatarUrl ? (
              ExpoImage ? (
                <ExpoImage
                  source={sellerAvatarUrl}
                  style={styles.avatar}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <Image source={{ uri: sellerAvatarUrl }} style={styles.avatar} resizeMode="cover" />
              )
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarPlaceholderText}>{sellerInitial}</Text>
              </View>
            )}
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

        {/* Image carousel or single image */}
        {images.length > 0 ? (
          hasMultipleImages ? (
            <View style={styles.carouselContainer}>
              <ScrollView
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                style={styles.carousel}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                {images.map((img, i) => (
                  <Pressable
                    key={i}
                    style={styles.carouselSlide}
                    onPress={() => handleImagePress(i)}
                  >
                    {ExpoImage ? (
                      <ExpoImage
                        source={getThumbnailUrl(img) ?? img}
                        style={styles.image}
                        contentFit="cover"
                        transition={150}
                      />
                    ) : (
                      <Image
                        source={{ uri: getThumbnailUrl(img) ?? img }}
                        style={styles.image}
                        resizeMode="cover"
                      />
                    )}
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.dots}>
                {images.map((_, i) => (
                  <View
                    key={i}
                    style={[styles.dot, i === activeImageIndex && styles.dotActive]}
                  />
                ))}
              </View>
              {isFeatured ? (
                <View style={styles.featuredBadge}>
                  <Star size={10} color={colors.ink} />
                  <Text style={styles.featuredText}>Featured</Text>
                </View>
              ) : null}
            </View>
          ) : (
            <Pressable
              style={styles.imageWrapper}
              onPress={() => handleImagePress(0)}
            >
              {ExpoImage ? (
                <ExpoImage
                  source={getThumbnailUrl(images[0]) ?? images[0]}
                  style={styles.image}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <Image
                  source={{ uri: getThumbnailUrl(images[0]) ?? images[0] }}
                  style={styles.image}
                  resizeMode="cover"
                />
              )}
              {isFeatured ? (
                <View style={styles.featuredBadge}>
                  <Star size={10} color={colors.ink} />
                  <Text style={styles.featuredText}>Featured</Text>
                </View>
              ) : null}
            </Pressable>
          )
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

      {/* Image preview modal */}
      <Modal
        visible={previewVisible}
        transparent
        onRequestClose={() => setPreviewVisible(false)}
      >
        <View style={styles.previewOverlay}>
          <Pressable style={styles.previewClose} onPress={() => setPreviewVisible(false)}>
            <Text style={styles.previewCloseText}>✕</Text>
          </Pressable>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.previewScroll}
            contentContainerStyle={styles.previewScrollContent}
          >
            {images.map((img, i) => (
              <View key={i} style={styles.previewSlide}>
                {ExpoImage ? (
                  <ExpoImage
                    source={getGalleryImageUrl(img) ?? img}
                    style={styles.previewImage}
                    contentFit="contain"
                  />
                ) : (
                  <Image
                    source={{ uri: getGalleryImageUrl(img) ?? img }}
                    style={styles.previewImage}
                    resizeMode="contain"
                  />
                )}
              </View>
            ))}
          </ScrollView>
          {hasMultipleImages && (
            <View style={styles.previewDots}>
              {images.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === previewIndex && styles.dotActive]}
                />
              ))}
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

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
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    flexShrink: 0,
  },
  avatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: c.canopy,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarPlaceholderText: {
    fontSize: 10,
    fontWeight: "600",
    color: c.citron,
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
  carouselContainer: {
    width: "100%" as unknown as number,
    aspectRatio: 4 / 3,
  },
  carousel: {
    width: "100%" as unknown as number,
    height: "100%" as unknown as number,
  },
  carouselSlide: {
    width: "100%" as unknown as number,
    height: "100%" as unknown as number,
  },
  imageWrapper: {
    width: "100%" as unknown as number,
    aspectRatio: 4 / 3,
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
  dots: {
    position: "absolute",
    bottom: spacing[2],
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.5)",
  },
  dotActive: {
    backgroundColor: c.surface,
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
  // Preview modal styles
  previewOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  previewClose: {
    position: "absolute",
    top: 50,
    right: spacing[4],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  previewCloseText: {
    color: c.surface,
    fontSize: 18,
    fontWeight: "600",
  },
  previewScroll: {
    width: "100%" as unknown as number,
    height: "70%" as unknown as number,
  },
  previewScrollContent: {
    alignItems: "center",
  },
  previewSlide: {
    width: SCREEN_WIDTH,
    height: "100%" as unknown as number,
    alignItems: "center",
    justifyContent: "center",
  },
  previewImage: {
    width: SCREEN_WIDTH - spacing[4] * 2,
    height: "90%" as unknown as number,
  },
  previewDots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
    marginTop: spacing[4],
  },
});