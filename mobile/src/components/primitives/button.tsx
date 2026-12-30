import { Pressable, Text, type TextStyle, type ViewStyle } from "react-native";
import { radius, spacing, typography, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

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

const createVariantStyles = (c: ColorTokens): Record<ButtonVariant, {
  bg: string;
  text: string;
  border: string;
  borderWidth: number;
  shadow: boolean;
}> => ({
  primary: {
    bg: c.primary,
    text: c.surface,
    border: c.primary,
    borderWidth: 0,
    shadow: true,
  },
  secondary: {
    bg: c.secondary,
    text: c.surface,
    border: c.secondary,
    borderWidth: 0,
    shadow: true,
  },
  outline: {
    bg: c.surface,
    text: c.primary,
    border: c.border,
    borderWidth: 1,
    shadow: false,
  },
  ghost: {
    bg: "transparent",
    text: c.primary,
    border: "transparent",
    borderWidth: 0,
    shadow: false,
  },
  danger: {
    bg: c.error,
    text: c.surface,
    border: c.error,
    borderWidth: 0,
    shadow: true,
  },
});

const sizeStyles: Record<ButtonSize, { paddingV: number; paddingH: number; fontSize: number }> = {
  sm: { paddingV: spacing[2], paddingH: spacing[4], fontSize: typography.bodySm },
  md: { paddingV: spacing[3], paddingH: spacing[5], fontSize: typography.body },
  lg: { paddingV: spacing[4], paddingH: spacing[6], fontSize: typography.cardHeading },
};

export function Button({ variant = "primary", size = "md", label, fullWidth, style, disabled, onPress }: ButtonProps) {
  const colors = useColors();
  const variantStyles = createVariantStyles(colors);
  const v = variantStyles[variant];
  const s = sizeStyles[size];

  const buttonStyle: ViewStyle = {
    backgroundColor: v.bg,
    borderRadius: radius.pill,
    paddingVertical: s.paddingV,
    paddingHorizontal: s.paddingH,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: v.borderWidth,
    borderColor: v.border,
    opacity: disabled ? 0.4 : 1,
    ...(v.shadow ? {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 2,
    } : {}),
    ...(fullWidth ? { width: "100%" as unknown as number } : {}),
  };

  const textStyle: TextStyle = {
    color: v.text,
    fontSize: s.fontSize,
    fontWeight: "600",
    textAlign: "center",
    letterSpacing: 0.3,
  };

  return (
    <Pressable style={[buttonStyle, style]} disabled={disabled} onPress={onPress}>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  );
}