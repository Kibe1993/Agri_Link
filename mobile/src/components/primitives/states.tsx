import { StyleSheet, View, Text, ActivityIndicator } from "react-native";
import { spacing, typography, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

export function EmptyState({ title, message }: { title: string; message?: string }) {
  const colors = useColors();
  const styles = createStyles(colors);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message?: string; onRetry?: () => void }) {
  const colors = useColors();
  const styles = createStyles(colors);
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.error }]}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {onRetry ? (
        <Text style={styles.retry} onPress={onRetry}>
          Tap to retry
        </Text>
      ) : null}
    </View>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const colors = useColors();
  const styles = createStyles(colors);
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? <Text style={styles.message}>{label}</Text> : null}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing[6],
    gap: spacing[2],
  },
  title: {
    fontSize: typography.cardHeading,
    fontWeight: "600",
    color: c.text,
    textAlign: "center",
  },
  message: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    textAlign: "center",
  },
  retry: {
    fontSize: typography.bodySm,
    color: c.copper,
    fontWeight: "600",
    marginTop: spacing[2],
  },
});