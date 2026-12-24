import { StyleSheet, View, Text, Image, Pressable, ScrollView, Dimensions } from "react-native";
import { useState, useCallback, useRef, type ComponentRef } from "react";
import { colors, spacing, typography, radius } from "@/styles/tokens";
import { ImageIcon, ChevronLeft, ChevronRight } from "lucide-react-native";

export type MediaItem = {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  alt?: string;
};

interface MediaGalleryProps {
  items: MediaItem[];
  listingTitle: string;
}

const SCREEN_WIDTH = Dimensions.get("window").width;
type ScrollViewInstance = ComponentRef<typeof ScrollView>;

export function MediaGallery({ items, listingTitle }: MediaGalleryProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleScroll = useCallback((event: { nativeEvent: { contentOffset: { x: number } } }) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setActiveIndex(index);
  }, []);

  const goToIndex = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(index, items.length - 1));
    scrollRef.current?.scrollTo({ x: clamped * SCREEN_WIDTH, animated: true });
  }, [items.length]);

  if (items.length === 0) {
    return (
      <View style={styles.empty}>
        <ImageIcon size={48} color={colors.textSecondary} />
        <Text style={styles.emptyText}>No images</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.scroll}
      >
        {items.map((item) => (
          <View key={item.id} style={styles.slide}>
            <Image
              source={{ uri: item.url }}
              style={styles.image}
              resizeMode="cover"
              accessible
              accessibilityLabel={item.alt ?? listingTitle}
            />
          </View>
        ))}
      </ScrollView>

      {items.length > 1 ? (
        <>
          {activeIndex > 0 ? (
            <Pressable
              style={[styles.navButton, styles.navLeft]}
              onPress={() => goToIndex(activeIndex - 1)}
              hitSlop={8}
            >
              <ChevronLeft size={24} color={colors.surface} />
            </Pressable>
          ) : null}
          {activeIndex < items.length - 1 ? (
            <Pressable
              style={[styles.navButton, styles.navRight]}
              onPress={() => goToIndex(activeIndex + 1)}
              hitSlop={8}
            >
              <ChevronRight size={24} color={colors.surface} />
            </Pressable>
          ) : null}
          <View style={styles.indicatorRow}>
            {items.map((item, i) => (
              <View
                key={item.id}
                style={[styles.indicator, i === activeIndex && styles.indicatorActive]}
              />
            ))}
          </View>
          <View style={styles.counterBadge}>
            <Text style={styles.counterText}>
              {activeIndex + 1} / {items.length}
            </Text>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.75,
    backgroundColor: colors.secondaryLight,
  },
  scroll: { flex: 1 },
  slide: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75 },
  image: { width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.75 },
  empty: {
    width: SCREEN_WIDTH,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.secondaryLight,
    gap: spacing[2],
  },
  emptyText: { fontSize: typography.bodySm, color: colors.textSecondary },
  navButton: {
    position: "absolute",
    top: "50%",
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  navLeft: { left: spacing[2] },
  navRight: { right: spacing[2] },
  indicatorRow: {
    position: "absolute",
    bottom: spacing[3],
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing[1],
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  indicatorActive: { backgroundColor: colors.surface, width: 18 },
  counterBadge: {
    position: "absolute",
    top: spacing[2],
    right: spacing[2],
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: radius.pill,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  counterText: { fontSize: typography.metadata, color: colors.surface, fontWeight: "600" },
});