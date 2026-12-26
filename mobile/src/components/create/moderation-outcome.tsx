import { StyleSheet, View, Text } from "react-native";
import { useRouter } from "expo-router";
import { Pressable } from "react-native";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { AlertCircle, Edit3, XCircle } from "lucide-react-native";

type Props = {
  listingId: string;
  status: "rejected" | "corrections_requested";
  reason?: string | null;
};

export function ModerationOutcome({ listingId, status, reason }: Props) {
  const router = useRouter();

  const isRejected = status === "rejected";
  const title = isRejected ? "Listing Rejected" : "Corrections Requested";
  const defaultMessage = isRejected
    ? "Your listing has been rejected by our moderation team."
    : "Your listing needs some changes before it can be published.";
  const message = reason ?? defaultMessage;

  const handleEdit = () => {
    router.push({ pathname: "/create/[step]", params: { step: "1", editId: listingId } });
  };

  return (
    <View style={[styles.container, isRejected ? styles.rejected : styles.corrections]}>
      <View style={styles.header}>
        {isRejected ? (
          <XCircle size={20} color={colors.error} />
        ) : (
          <AlertCircle size={20} color={colors.warning} />
        )}
        <Text style={[styles.title, isRejected ? styles.rejectedTitle : styles.correctionsTitle]}>
          {title}
        </Text>
      </View>
      <Text style={styles.message}>{message}</Text>
      {!isRejected ? (
        <Pressable style={styles.editButton} onPress={handleEdit}>
          <Edit3 size={16} color={colors.surface} />
          <Text style={styles.editLabel}>Edit Listing</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.md,
    padding: spacing[4],
    gap: spacing[2],
    borderWidth: 1,
  },
  rejected: {
    backgroundColor: colors.errorBg,
    borderColor: colors.error,
  },
  corrections: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warning,
  },
  header: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  title: { fontSize: typography.body, fontWeight: "700" },
  rejectedTitle: { color: colors.errorText },
  correctionsTitle: { color: colors.warningText },
  message: { fontSize: typography.bodySm, color: colors.text, lineHeight: typography.bodySm * typography.lineHeightRelaxed },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignSelf: "flex-start",
    minHeight: layout.touchTargetMin,
    justifyContent: "center",
  },
  editLabel: { fontSize: typography.bodySm, fontWeight: "600", color: colors.surface },
});