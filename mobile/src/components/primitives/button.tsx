import { Pressable, Text, type TextStyle, type ViewStyle } from "react-native";
import { colors, radius, spacing, typography, layout } from "@/styles/tokens";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label: string;
  fullWidth?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: ViewStyle;

}

const variantStyles: Record<ButtonVariant, { bg: string; text: string; border: string }> = {
  primary: { bg: colors.primary, text: colors.surface, border: colors.primary },
  secondary: { bg: colors.secondary, text: colors.surface, border: colors.secondary },
  outline: { bg: "transparent", text: colors.primary, border: colors.primary },
  ghost: { bg: "transparent", text: colors.primary, border: "transparent" },
  danger: { bg: colors.error, text: colors.surface, border: colors.error },
};

const sizeStyles: Record<ButtonSize, { paddingV: number; paddingH: number; fontSize: number }> = {
  sm: { paddingV: spacing[2], paddingH: spacing[3], fontSize: typography.bodySm },
  md: { paddingV: spacing[3], paddingH: spacing[4], fontSize: typography.body },
  lg: { paddingV: spacing[4], paddingH: spacing[5], fontSize: typography.cardHeading },
};

export function Button({ variant = "primary", size = "md", label, fullWidth, style, disabled, onPress }: ButtonProps) {
  const v = variantStyles[variant];
  const s = sizeStyles[size];

  const buttonStyle: ViewStyle = {
    backgroundColor: v.bg,
    borderRadius: radius.md,
    paddingVertical: s.paddingV,
    paddingHorizontal: s.paddingH,
    minHeight: layout.touchTargetMin,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: variant === "outline" ? 1.5 : 0,
    borderColor: v.border,
    opacity: disabled ? 0.5 : 1,
    ...(fullWidth ? { width: "100%" as unknown as number } : {}),
  };

  const textStyle: TextStyle = {
    color: v.text,
    fontSize: s.fontSize,
    fontWeight: "600",
    textAlign: "center",
  };

  return (
    <Pressable style={[buttonStyle, style]} disabled={disabled} onPress={onPress}>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  );
}