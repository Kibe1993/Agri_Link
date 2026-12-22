import { StyleSheet, View, Text } from "react-native";
import { colors, spacing, typography, layout } from "@/styles/tokens";
import { WifiOff } from "lucide-react-native";

export function OfflineBanner({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <View style={styles.container}>
      <WifiOff size={16} color={colors.surface} />
      <Text style={styles.text}>You're offline — showing cached content</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    backgroundColor: colors.text,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    minHeight: 36,
  },
  text: {
    color: colors.surface,
    fontSize: typography.metadata,
    fontWeight: "500",
  },
});