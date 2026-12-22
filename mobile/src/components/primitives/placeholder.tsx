import { StyleSheet, View, Text } from "react-native";
import { colors, typography, spacing } from "@/styles/tokens";

interface PlaceholderProps {
  title: string;
  subtitle?: string;
}

export function Placeholder({ title, subtitle }: PlaceholderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ivory,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[6],
    gap: spacing[2],
  },
  title: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: colors.primary,
  },
  subtitle: {
    fontSize: typography.bodySm,
    color: colors.textSecondary,
    textAlign: "center",
  },
});