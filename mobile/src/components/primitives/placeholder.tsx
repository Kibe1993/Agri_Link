import { StyleSheet, View, Text } from "react-native";
import { typography, spacing, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

interface PlaceholderProps {
  title: string;
  subtitle?: string;
}

export function Placeholder({ title, subtitle }: PlaceholderProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: c.ivory,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[6],
    gap: spacing[2],
  },
  title: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.primary,
  },
  subtitle: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    textAlign: "center",
  },
});