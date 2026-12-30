import { StyleSheet, View, type ViewStyle } from "react-native";
import { radius, spacing, shadows, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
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
  const colors = useColors();
  const styles = createStyles(colors);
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

const createStyles = (c: ColorTokens) => StyleSheet.create({
  base: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
  },
  padded: {
    padding: spacing[4],
  },
});