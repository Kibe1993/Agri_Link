import { StyleSheet, View, Dimensions, type ImageStyle } from "react-native";
import { useRef, useCallback, useMemo } from "react";
import { Galeria } from "@nandorojo/galeria";
import { useColors } from "@/styles/theme-context";
import { radius } from "@/styles/tokens";
import { getGalleryImageUrl, getCardImageUrl } from "@/lib/cloudinary/transforms";
import { calculateFeedImageSize } from "@/lib/image/adaptive-image-size";

// Lazy-require expo-image (native module — requires dev build).
let ExpoImage: typeof import("expo-image").Image | null = null;
try { ExpoImage = require("expo-image").Image; } catch { ExpoImage = null; }

const SCREEN_WIDTH = Dimensions.get("window").width;

type Props = {
  /** Raw image URLs (will be Cloudinary-optimised for inline + viewer). */
  images: string[];
  /** Index of the image to show inline and to open the viewer at. */
  activeIndex: number;
  /** Called when the user swipes between images in the full-screen viewer. */
  onIndexChange: (index: number) => void;
  /** Called when the full-screen viewer is dismissed. */
  onDismiss: () => void;
  /** Container width in px — height is computed from the aspect-ratio cache. */
  width: number;
  /** Inline Cloudinary variant: "card" = 800px, "detail" = 1080px (cache-shared with viewer). */
  variant?: "card" | "detail";
  /** Accessibility label for the inline image. */
  alt: string;
};

/**
 * Full-screen image viewer powered by @nandorojo/galeria.
 *
 * **Always-mounted** (spec §10.2.1 R7): the `<Galeria>` provider is always
 * rendered — no lazy-mount gate.  The Galeria provider is a lightweight React
 * context; the heavy native full-screen view is created on open, not on mount.
 * One tap on `<Galeria.Image>` opens the viewer immediately (no double-tap,
 * no blink).
 *
 * The inline image uses `expo-image` with `contentFit="cover"` in a fixed 4:5
 * container — controlled cropping with no letterboxing or blurred backgrounds.
 * The viewer shows the original 1080px variant (complete, uncropped).
 *
 * Spec §2-§5 (feed image presentation).
 */
export function FullScreenImageViewer({
  images,
  activeIndex,
  onIndexChange,
  onDismiss,
  width,
  variant = "card",
  alt,
}: Props) {
  const colors = useColors();


  // Track the viewer's current index in a ref so we don't re-render on every
  // swipe (which would cause the inline image to flicker behind the viewer).
  const viewerIndexRef = useRef(activeIndex);

  // Viewer URLs: always 1080px unblurred (spec §10.3.1 R13, §10.6.1 R6).
  const viewerUrls = useMemo(
    () => images.map((url) => getGalleryImageUrl(url) ?? url),
    [images],
  );

  // Clamp activeIndex to valid range
  const clampedIndex = Math.max(0, Math.min(activeIndex, images.length - 1));
  const originalUrl = images[clampedIndex] ?? "";

  // Inline URL: card variant → 800px, detail variant → 1080px (cache-shared with viewer).
  const inlineUrl = useMemo(() => {
    if (!originalUrl) return "";
    if (variant === "detail") return getGalleryImageUrl(originalUrl) ?? originalUrl;
    return getCardImageUrl(originalUrl) ?? originalUrl;
  }, [originalUrl, variant]);

  // Fixed feed container — 4:5 portrait, capped at SCREEN_WIDTH * 1.2.
  // Consistent card height regardless of image dimensions (spec §2).
  const feedSize = calculateFeedImageSize({
    availableWidth: width,
    targetAspectRatio: 4 / 5,
    maxHeight: Math.round(SCREEN_WIDTH * 1.2),
  });
  const containerHeight = feedSize?.height ?? 360;

  const containerStyle: ImageStyle = useMemo(
    () => ({
      width,
      height: containerHeight,
      borderRadius: radius.lg,
    }),
    [width, containerHeight],
  );

  const handleIndexChange = useCallback(
    (event: { nativeEvent: { currentIndex: number } }) => {
      viewerIndexRef.current = event.nativeEvent.currentIndex;
      onIndexChange(event.nativeEvent.currentIndex);
    },
    [onIndexChange],
  );

  const handleDismiss = useCallback(() => {
    onDismiss();
  }, [onDismiss]);


  if (viewerUrls.length === 0 || !inlineUrl) {
    return <View style={containerStyle} />;
  }

  return (
    <Galeria urls={viewerUrls} theme="dark">
      <Galeria.Image
        index={clampedIndex}
        onIndexChange={handleIndexChange}
        onDismiss={handleDismiss}
        style={containerStyle}
      >
        {ExpoImage ? (
          <ExpoImage
            source={inlineUrl}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="center"
            priority="high"
            transition={200}
            accessible
            accessibilityLabel={alt}
          />
        ) : (
          <View style={StyleSheet.absoluteFill} />
        )}
      </Galeria.Image>
    </Galeria>
  );
}