import { StyleSheet, View, Text } from "react-native";
import { colors, spacing, typography, radius } from "@/styles/tokens";

type Props = {
  title: string;
  price: number;
  priceUnit: string | null;
  categoryName: string | null;
  fee: number | null;
  status: "idle" | "publishing" | "pending" | "active" | "failed";
  customerMessage?: string | null;
};

export function PublishSummary({ title, price, priceUnit, categoryName, fee, status, customerMessage }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Publish Summary</Text>

      <View style={styles.card}>
        <Row label="Listing" value={title} />
        {categoryName ? <Row label="Category" value={categoryName} /> : null}
        <Row label="Price" value={`KES ${price.toLocaleString()} / ${priceUnit ?? "unit"}`} />
        {fee != null && fee > 0 ? <Row label="Listing fee" value={`KES ${fee.toLocaleString()}`} highlight /> : null}
        {fee === 0 ? <Row label="Listing fee" value="Free" highlight /> : null}
      </View>

      {status === "pending" && customerMessage ? (
        <View style={styles.messageBox}>
          <Text style={styles.messageText}>{customerMessage}</Text>
        </View>
      ) : null}

      {status === "pending" ? (
        <View style={styles.statusRow}>
          <Text style={styles.statusText}>Waiting for M-Pesa confirmation...</Text>
        </View>
      ) : null}

      {status === "active" ? (
        <View style={[styles.statusRow, styles.successRow]}>
          <Text style={[styles.statusText, styles.successText]}>Listing published successfully!</Text>
        </View>
      ) : null}

      {status === "failed" ? (
        <View style={[styles.statusRow, styles.errorRow]}>
          <Text style={[styles.statusText, styles.errorText]}>Payment failed. You can retry.</Text>
        </View>
      ) : null}
    </View>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, highlight && styles.valueHighlight]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing[3] },
  heading: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[2],
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: spacing[3] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: colors.textSecondary },
  value: { fontSize: typography.bodySm, color: colors.text, textAlign: "right", flex: 1 },
  valueHighlight: { fontWeight: "700", color: colors.primary },
  messageBox: {
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.warningBg,
  },
  messageText: { fontSize: typography.bodySm, color: colors.warningText },
  statusRow: {
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.infoBg,
    alignItems: "center",
  },
  statusText: { fontSize: typography.bodySm, fontWeight: "600", color: colors.infoText },
  successRow: { backgroundColor: colors.successBg },
  successText: { color: colors.successText },
  errorRow: { backgroundColor: colors.errorBg },
  errorText: { color: colors.errorText },
});