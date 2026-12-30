import { View, Text, type TextStyle, type StyleProp } from "react-native";
import { MessageCircle } from "lucide-react-native";
import { typography, radius, spacing, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

type ListingPriceProps = {
  price: number | null;
  priceType: "fixed" | "quote";
  priceUnit?: string | null;
  style?: StyleProp<TextStyle>;
};

/**
 * Shared price display for listing cards and detail screens.
 * Shows a "Contact for pricing" badge when priceType is "quote" or price is null.
 * Otherwise shows "KES {price}" with optional unit suffix.
 */
export function ListingPrice({ price, priceType, priceUnit, style }: ListingPriceProps) {
  const colors = useColors();
  const quoteBadgeStyles = createQuoteBadgeStyles(colors);
  if (priceType === "quote" || price === null || price === 0) {
    return (
      <View style={quoteBadgeStyles.badge}>
        <MessageCircle size={14} color={colors.primary} />
        <Text style={[quoteBadgeStyles.text, style]}>Contact for pricing</Text>
      </View>
    );
  }
  const formatted = price.toLocaleString();
  const suffix = priceUnit ? ` / ${priceUnit}` : "";
  return <Text style={[{ fontSize: typography.body, fontWeight: "600", color: colors.text }, style]}>KES {formatted}{suffix}</Text>;
}

const createQuoteBadgeStyles = (c: ColorTokens) => ({
  badge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: spacing[1],
    backgroundColor: `${c.primary}14`,
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: `${c.primary}33`,
    alignSelf: "flex-start" as const,
  },
  text: {
    fontSize: typography.bodySm,
    fontWeight: "600" as const,
    color: c.primary,
  },
});