import { View, Text, Image, type ViewStyle, type ImageStyle, type StyleProp } from "react-native";
import { useState } from "react";
import { useColors } from "@/styles/theme-context";

// Lazy-load expo-image (native module — requires dev build rebuild).
// Same guard pattern as ListingCard and MediaGallery to avoid Expo Go crashes.
let ExpoImage: typeof import("expo-image").Image | null = null;
try {
  ExpoImage = require("expo-image").Image;
} catch {
  ExpoImage = null;
}

type SellerAvatarProps = {
  profileImageUrl: string | null;
  name: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * Shared seller avatar primitive.
 * Renders the seller's profile image when available and loadable;
 * falls back to an initial-letter tile on null/empty URL or load error.
 */
export function SellerAvatar({ profileImageUrl, name, size = 36, style }: SellerAvatarProps) {
  const colors = useColors();
  const [imageFailed, setImageFailed] = useState(false);

  const radius = size / 2;
  const initial = (name?.charAt(0) ?? "?").toUpperCase() || "?";
  const hasValidUrl = typeof profileImageUrl === "string" && profileImageUrl.length > 0 && !imageFailed;

  const tileStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: radius,
    backgroundColor: colors.citron,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  if (!hasValidUrl) {
    return (
      <View style={[tileStyle, style]}>
        <Text
          style={{
            fontSize: Math.max(10, size * 0.4),
            fontWeight: "700",
            color: colors.ink,
          }}
        >
          {initial}
        </Text>
      </View>
    );
  }

  if (ExpoImage) {
    return (
      <ExpoImage
        source={profileImageUrl as string}
        style={[{ width: size, height: size, borderRadius: radius, flexShrink: 0 }, style as StyleProp<ImageStyle>]}
        contentFit="cover"
        transition={150}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <Image
      source={{ uri: profileImageUrl as string }}
      style={[{ width: size, height: size, borderRadius: radius, flexShrink: 0 }, style as StyleProp<ImageStyle>]}
      resizeMode="cover"
      onError={() => setImageFailed(true)}
    />
  );
}