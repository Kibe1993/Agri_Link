import { StyleSheet, View, Pressable, ScrollView, Image } from "react-native";
import { useMemo, useRef, useEffect, type ComponentRef } from "react";
import { spacing, radius, typography, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Play, FileText } from "lucide-react-native";
import { getThumbnailUrl } from "@/lib/cloudinary/transforms";
import type { MediaItem } from "@/components/composite/media-types";

// Lazy-load expo-image (native module — requires dev build rebuild)
let ExpoImage: typeof import("expo-image").Image | null = null;
try { ExpoImage = require("expo-image").Image; } catch { ExpoImage = null; }

type ScrollViewInstance = ComponentRef<typeof ScrollView>;

type Props = {
  items: MediaItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
};

const THUMB_SIZE = 64;

/**
 * Horizontal scrollable thumbnail strip for the listing media gallery.
 * Shows all items (images, videos, documents) as small thumbnails.
 * The active thumbnail is highlighted with a border.  Video thumbnails
 * show a play icon overlay; document thumbnails show a file icon.
 */
export function MediaThumbnailGrid({ items, activeIndex, onSelect }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const scrollRef = useRef<ScrollViewInstance>(null);

  // Memoize thumbnail URLs — avoids recomputing Cloudinary transforms on
  // every render (e.g. when activeIndex changes).
  const thumbUrls = useMemo(
    () =>
      items.map((item) => {
        const type = item.mediaType ?? "image";
        return type === "image"
          ? (getThumbnailUrl(item.url) ?? item.url)
          : (item.thumbnailUrl ? getThumbnailUrl(item.thumbnailUrl) ?? item.thumbnailUrl : null);
      }),
    [items],
  );

  // Scroll the active thumbnail into view when it changes
  useEffect(() => {
    if (activeIndex < 0 || activeIndex >= items.length) return;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        x: Math.max(0, activeIndex * (THUMB_SIZE + spacing[2]) - spacing[4]),
        animated: true,
      });
    }, 50);
    return () => clearTimeout(timer);
  }, [activeIndex, items.length]);

  if (items.length <= 1) return null;

  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {items.map((item, index) => {
        const type = item.mediaType ?? "image";
        const isActive = index === activeIndex;
        const thumbUrl = thumbUrls[index];

        return (
          <Pressable
            key={item.id}
            style={[styles.thumb, isActive && styles.thumbActive]}
            onPress={() => onSelect(index)}
            hitSlop={2}
          >
            {thumbUrl ? (
              ExpoImage ? (
                <ExpoImage
                  source={thumbUrl}
                  style={styles.thumbImage}
                  contentFit="cover"
                  transition={150}
                />
              ) : (
                <Image source={{ uri: thumbUrl }} style={styles.thumbImage} resizeMode="cover" />
              )
            ) : (
              <View style={[styles.thumbImage, styles.thumbPlaceholder]}>
                <FileText size={20} color={colors.textSecondary} />
              </View>
            )}
            {type === "video" ? (
              <View style={styles.videoBadge}>
                <Play size={12} color={colors.surface} fill={colors.surface} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}


const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: "transparent",
    overflow: "hidden",
  },
  thumbActive: {
    borderColor: c.primary,
  },
  thumbImage: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
  },
  thumbPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: c.secondaryLight,
  },
  videoBadge: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
});