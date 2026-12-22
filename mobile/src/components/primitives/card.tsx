import { StyleSheet, View, type ViewStyle } from "react-native";
import { colors, radius, spacing, shadows } from "@/styles/tokens";
import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  style?: ViewStyle;
  padded?: boolean;
  elevation?: "none" | "sm" | "md" | "lg";
}

const elevationMap = {
  none: {},
  sm: shadows.sm,
  md: shadows.md,
  lg: shadows.lg,
} as const;

export function Card({ children, style, padded = true, elevation = "sm" }: CardProps) {
  return (
    <View
      style={[
        styles.base,
        elevationMap[elevation],
        padded && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  padded: {
    padding: spacing[4],
  },
});