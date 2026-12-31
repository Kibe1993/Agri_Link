import { StyleSheet, View, type ImageStyle } from "react-native";
import { useMemo } from "react";
import { useColors } from "@/styles/theme-context";
import { calculateFeedImageSize } from "@/lib/image/adaptive-image-size";

// Lazy-require expo-image (native module — requires dev build).
let ExpoImage: typeof import("expo-image").Image | null = null;
try {
  ExpoImage = require("expo-image").Image;
} catch {
  ExpoImage = null;
}

export type FeedImageProps = {
  /** Image URL. */
  source: string;
  /** Accessibility label. */
  alt: string;
  /** Available container width in logical pixels. */
  availableWidth: number;
  /**
   * Target container aspect ratio (width / height).
   * Default 4/5 (portrait feed).
   */
  targetAspectRatio?: number;
  /** Maximum container height. Pass null/undefined for no cap. */
  maxHeight?: number | null;
  /** Decode priority (default "high"). */
  priority?: "low" | "normal" | "high";
  /** Called when the image fails to load. */
  onError?: () => void;
  /** Additional style applied to the container. */
  style?: ImageStyle;
};

/**
 * FeedImage — renders an image in a fixed-aspect-ratio container using `cover`.
 *
 * The container size is computed from `availableWidth` and `targetAspectRatio`
 * (default 4:5 portrait). The image fills the container with controlled
 * cropping — no letterboxing, no blurred backgrounds, no excessive empty space.
 *
 * Tall images no longer make cards excessively long. The feed has a consistent
 * visual rhythm regardless of image dimensions.
 *
 * The original photograph is preserved — clicking opens the full-screen viewer
 * which shows the complete uncropped image.
 *
 * Spec §2-§5 (feed image presentation).
 */
export function FeedImage({
  source,
  alt,
  availableWidth,
  targetAspectRatio,
  maxHeight,
  priority = "high",
  onError,
  style,
}: FeedImageProps) {
  const colors = useColors();

  const size = useMemo(
    () =>
      calculateFeedImageSize({
        availableWidth,
        targetAspectRatio,
        maxHeight: maxHeight ?? undefined,
      }),
    [availableWidth, targetAspectRatio, maxHeight],
  );

  const handleError = useMemo(() => () => onError?.(), [onError]);

  // Invalid availableWidth — render nothing.
  if (!size) {
    return <View style={[style, { width: availableWidth, height: 0 }]} />;
  }

  const containerStyle: ImageStyle = {
    width: size.width,
    height: size.height,
    overflow: "hidden",
  };

  // expo-image not available — render placeholder.
  if (!ExpoImage) {
    return (
      <View
        style={[style, containerStyle, { backgroundColor: colors.cardDark }]}
        accessible
        accessibilityLabel={alt}
      />
    );
  }

  return (
    <View style={[style, containerStyle]}>
      <ExpoImage
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="center"
        priority={priority}
        transition={200}
        accessible
        accessibilityLabel={alt}
        onError={handleError}
      />
    </View>
  );
}