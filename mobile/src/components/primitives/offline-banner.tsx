import { StyleSheet, View, Text } from "react-native";
import { spacing, typography, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { WifiOff } from "lucide-react-native";

export function OfflineBanner({ visible }: { visible: boolean }) {
  const colors = useColors();
  const styles = createStyles(colors);
  if (!visible) return null;
  return (
    <View style={styles.container}>
      <WifiOff size={16} color={colors.surface} />
      <Text style={styles.text}>You're offline — showing cached content</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    backgroundColor: c.text,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    minHeight: 36,
  },
  text: {
    color: c.surface,
    fontSize: typography.metadata,
    fontWeight: "500",
  },
});