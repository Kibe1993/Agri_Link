import { StyleSheet, View, Text } from "react-native";
import { useRouter } from "expo-router";
import { Pressable } from "react-native";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { AlertCircle, Edit3, XCircle } from "lucide-react-native";

type Props = {
  listingId: string;
  status: "rejected" | "corrections_requested";
  reason?: string | null;
};

export function ModerationOutcome({ listingId, status, reason }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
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

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    borderRadius: radius.md,
    padding: spacing[4],
    gap: spacing[2],
    borderWidth: 1,
  },
  rejected: {
    backgroundColor: c.errorBg,
    borderColor: c.error,
  },
  corrections: {
    backgroundColor: c.warningBg,
    borderColor: c.warning,
  },
  header: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  title: { fontSize: typography.body, fontWeight: "700" },
  rejectedTitle: { color: c.errorText },
  correctionsTitle: { color: c.warningText },
  message: { fontSize: typography.bodySm, color: c.text, lineHeight: typography.bodySm * typography.lineHeightRelaxed },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
    backgroundColor: c.primary,
    alignSelf: "flex-start",
    minHeight: layout.touchTargetMin,
    justifyContent: "center",
  },
  editLabel: { fontSize: typography.bodySm, fontWeight: "600", color: c.surface },
});