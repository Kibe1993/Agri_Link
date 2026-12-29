import { StyleSheet, View, Text, Pressable, Image } from "react-native";
import { useRouter } from "expo-router";
import { colors, spacing, radius, typography, shadows } from "@/styles/tokens";
import { Star, MapPin } from "lucide-react-native";
import { getThumbnailUrl } from "@/lib/cloudinary/transforms";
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

export function ListingCard({ item, variant = "default", onPress }: ListingCardProps) {
  const router = useRouter();
  const id = isFeedItem(item) ? item.listing_id : item.id;
  const title = item.title;
  const price = item.price;
  const priceUnit = item.price_unit;
  const primaryImage = isFeedItem(item) ? item.primary_image_url : item.primary_image_url;
  const categoryName = isFeedItem(item) ? item.category_name : item.category_name;
  const categorySlug = isFeedItem(item) ? item.category_slug : item.category_slug;
  const countyName = isFeedItem(item) ? null : item.county_name;
  const locality = isFeedItem(item) ? null : item.locality;
  const isFeatured = isFeedItem(item) ? false : item.is_featured;
  const slug = isFeedItem(item) ? item.slug : item.slug;

  const locationText = locality ?? countyName ?? "Kenya";

  // Flatten the conditional style so it is a single object — expo-router's
  // <Slot> (used by <Link asChild>) throws on array styles.
  const cardStyle =
    variant === "compact"
      ? StyleSheet.flatten([styles.card, styles.compact])
      : styles.card;

  return (
    <Pressable
      style={cardStyle}
      onPress={() => {
        onPress?.();
        router.push(`/listing/${id}`);
      }}
    >
        {primaryImage ? (
          ExpoImage ? (
            <ExpoImage source={getThumbnailUrl(primaryImage) ?? primaryImage} style={styles.image} contentFit="cover" transition={150} />
          ) : (
            <Image source={{ uri: getThumbnailUrl(primaryImage) ?? primaryImage }} style={styles.image} resizeMode="cover" />
          )
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]}>
            <Text style={styles.imagePlaceholderText}>{categoryName.charAt(0)}</Text>
          </View>
        )}

        {isFeatured ? (
          <View style={styles.featuredBadge}>
            <Star size={10} color={colors.surface} />
            <Text style={styles.featuredText}>Featured</Text>
          </View>
        ) : null}

        <View style={styles.content}>
          <Text style={styles.categoryBadge}>{categoryName}</Text>
          <Text style={styles.title} numberOfLines={2}>{title}</Text>
          <View style={styles.priceRow}>
            <Text style={styles.price}>KSh {price.toLocaleString()}</Text>
            {priceUnit ? <Text style={styles.priceUnit}>/{priceUnit}</Text> : null}
          </View>
          <View style={styles.locationRow}>
            <MapPin size={12} color={colors.textSecondary} />
            <Text style={styles.location} numberOfLines={1}>{locationText}</Text>
          </View>
        </View>
      </Pressable>

  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadows.sm,
  },
  compact: {
    flexDirection: "row",
  },
  image: {
    width: "100%" as unknown as number,
    aspectRatio: 4 / 3,
    backgroundColor: colors.secondaryLight,
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  imagePlaceholderText: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.primary,
    opacity: 0.3,
  },
  featuredBadge: {
    position: "absolute",
    top: spacing[2],
    right: spacing[2],
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: colors.copper,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  featuredText: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.surface,
  },
  content: {
    padding: spacing[3],
    gap: spacing[1],
  },
  categoryBadge: {
    fontSize: typography.metadata,
    fontWeight: "500",
    color: colors.secondary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
  },
  title: {
    fontSize: typography.body,
    fontWeight: "600",
    color: colors.text,
    lineHeight: typography.body * typography.lineHeightTight,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
    marginTop: spacing[1],
  },
  price: {
    fontSize: typography.body,
    fontWeight: "700",
    color: colors.primary,
  },
  priceUnit: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing[1],
  },
  location: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    flex: 1,
  },
});