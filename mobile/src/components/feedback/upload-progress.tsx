import { StyleSheet, View, Text, Pressable } from "react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { CheckCircle2, AlertCircle, Loader2, X } from "lucide-react-native";

export type UploadItemStatus = "pending" | "uploading" | "done" | "error";

export type UploadItem = {
  id: string;
  filename: string;
  status: UploadItemStatus;
  progress?: number;
  error?: string;
};

type Props = {
  items: UploadItem[];
  onRetry?: (id: string) => void;
  onRemove?: (id: string) => void;
};

export function UploadProgress({ items, onRetry, onRemove }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);

  if (items.length === 0) return null;

  return (
    <View style={styles.container}>
      {items.map((item) => (
        <View key={item.id} style={styles.item}>
          <View style={styles.itemLeft}>
            {item.status === "uploading" ? (
              <Loader2 size={18} color={colors.primary} />
            ) : item.status === "done" ? (
              <CheckCircle2 size={18} color={colors.success} />
            ) : item.status === "error" ? (
              <AlertCircle size={18} color={colors.error} />
            ) : (
              <View style={styles.pendingDot} />
            )}
            <Text style={styles.filename} numberOfLines={1}>
              {item.filename}
            </Text>
          </View>

          {item.status === "uploading" && item.progress != null ? (
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(item.progress * 100, 100)}%` }]} />
            </View>
          ) : null}

          {item.status === "error" ? (
            <View style={styles.itemActions}>
              {onRetry ? (
                <Pressable style={styles.actionButton} onPress={() => onRetry(item.id)}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              ) : null}
              {onRemove ? (
                <Pressable style={styles.actionButton} onPress={() => onRemove(item.id)}>
                  <X size={16} color={colors.error} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {item.status === "done" && onRemove ? (
            <Pressable style={styles.actionButton} onPress={() => onRemove(item.id)}>
              <X size={16} color={colors.textSecondary} />
            </Pressable>
          ) : null}

          {item.status === "error" && item.error ? (
            <Text style={styles.errorText}>{item.error}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[2] },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[2],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    flexWrap: "wrap",
  },
  itemLeft: { flexDirection: "row", alignItems: "center", gap: spacing[2], flex: 1, minWidth: 0 },
  pendingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: c.border,
  },
  filename: { fontSize: typography.bodySm, color: c.text, flex: 1 },
  progressTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.border,
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: c.primary, borderRadius: 2 },
  itemActions: { flexDirection: "row", gap: spacing[1], alignItems: "center" },
  actionButton: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: radius.sm,
    minHeight: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  retryText: { fontSize: typography.metadata, fontWeight: "600", color: c.primary },
  errorText: {
    fontSize: typography.metadata,
    color: c.error,
    width: "100%",
    marginTop: 2,
  },
});