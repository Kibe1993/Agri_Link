import { StyleSheet, View, Text, ActivityIndicator } from "react-native";
import { colors, spacing, typography } from "@/styles/tokens";

export function EmptyState({ title, message }: { title: string; message?: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message?: string; onRetry?: () => void }) {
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
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? <Text style={styles.message}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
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
    color: colors.text,
    textAlign: "center",
  },
  message: {
    fontSize: typography.bodySm,
    color: colors.textSecondary,
    textAlign: "center",
  },
  retry: {
    fontSize: typography.bodySm,
    color: colors.copper,
    fontWeight: "600",
    marginTop: spacing[2],
  },
});