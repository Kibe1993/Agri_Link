import { StyleSheet, View, Platform, type ImageStyle } from "react-native";
import { useState, useCallback } from "react";
import { useColors } from "@/styles/theme-context";

// Lazy-require expo-image (native module — requires dev build).
// Design §1.2.2: null-guard so the component doesn't crash if the native
// module isn't present (e.g. in Expo Go or a stale build).
let ExpoImage: typeof import("expo-image").Image | null = null;
try {
  ExpoImage = require("expo-image").Image;
} catch {
  ExpoImage = null;
}

export type TwoLayerImageProps = {
  /** Display-variant image URL (both layers use the same URL for cache sharing). */
  source: string;
  /** Accessibility label for the foreground image. */
  alt: string;
  /** Container style — must include numeric width and height. */
  style: ImageStyle;
  /** Foreground decode priority (default "high"). */
  priority?: "low" | "normal" | "high";
  /** Called with natural dimensions after the foreground decodes. */
  onDimensions?: (width: number, height: number) => void;
};

/**
 * Two-layer image composite: blurred `cover` background + sharp `contain` foreground.
 *
 * Background: same image, `contentFit="cover"`, blur, dim overlay → fills container.
 * Foreground: same image, `contentFit="contain"` → whole photograph visible, sharp.
 *
 * Both layers use the same `source` URL so `expo-image` cache serves both from
 * one fetch + one decode (spec §10.5.1 R2, design Decision 4).
 *
 * Spec §10.3.1, design §2.1.3 / §2.2.2.
 */
export function TwoLayerImage({
  source,
  alt,
  style,
  priority = "high",
  onDimensions,
}: TwoLayerImageProps) {
  const colors = useColors();
  const [hasError, setHasError] = useState(false);

  // Platform-aware blur: Android gets ~75% of the token value to reduce jank
  // on lower-powered devices (spec §10.5.1 R7, design §2.7).
  const platformAwareBlur =
    Platform.OS === "android"
      ? Math.round(colors.imageBlurRadius * 0.75)
      : colors.imageBlurRadius;

  const handleLoad = useCallback(
    (e: { source: { width: number; height: number } }) => {
      const { width, height } = e.source;
      if (width > 0 && height > 0) {
        onDimensions?.(width, height);
      }
    },
    [onDimensions],
  );

  const handleError = useCallback(() => {
    setHasError(true);
  }, []);

  if (!ExpoImage) {
    return <View style={[style, { backgroundColor: colors.cardDark }]} />;
  }

  if (hasError) {
    return (
      <View
        style={[
          style,
          {
            backgroundColor: colors.cardDark,
            alignItems: "center",
            justifyContent: "center",
          },
        ]}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.bone09,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderWidth: 1.5,
              borderColor: colors.bone18,
              borderRadius: 10,
            }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[style, { overflow: "hidden", backgroundColor: colors.cardDark }]}>
      {/* Background layer: blurred cover fill — scaled up to ensure blur
          edges are fully beyond container bounds (prevents asymmetric bleed) */}
      <ExpoImage
        source={source}
        style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.2 }] }]}
        contentFit="cover"
        contentPosition="center"
        blurRadius={platformAwareBlur}
        priority="low"
        transition={200}
        onError={handleError}
        accessible={false}
      />
      {/* Dim overlay: subtle darkening for depth (spec §10.3.1 R4) */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.imageDimOverlay }]} />
      {/* Foreground layer: sharp contain — whole photograph visible */}
      <ExpoImage
        source={source}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        contentPosition="center"
        priority={priority}
        transition={200}
        accessible
        accessibilityLabel={alt}
        onLoad={handleLoad}
        onError={handleError}
      />
    </View>
  );
}