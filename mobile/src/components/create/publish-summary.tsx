import { StyleSheet, View, Text } from "react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

type Props = {
  title: string;
  price: number;
  priceUnit: string | null;
  categoryName: string | null;
  fee: number | null;
  status: "idle" | "publishing" | "pending" | "active" | "failed";
  customerMessage?: string | null;
  creditCost?: number;
  creditsAvailable?: number;
  subscriptionActive?: boolean;
};

export function PublishSummary({
  title,
  price,
  priceUnit,
  categoryName,
  fee,
  status,
  customerMessage,
  creditCost = 0,
  creditsAvailable = 0,
  subscriptionActive = false,
}: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const hasEnoughCredits = creditsAvailable >= creditCost && creditCost > 0;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Publish Summary</Text>

      <View style={styles.card}>
        <Row label="Listing" value={title} styles={styles} />
        {categoryName ? <Row label="Category" value={categoryName} styles={styles} /> : null}
        <Row label="Price" value={`KES ${price.toLocaleString()} / ${priceUnit ?? "unit"}`} styles={styles} />
        {subscriptionActive ? (
          <Row label="Payment" value="Subscription covers it" highlight styles={styles} />
        ) : fee != null && fee > 0 ? (
          <Row label="Listing fee" value={`KES ${fee.toLocaleString()}`} highlight styles={styles} />
        ) : fee === 0 ? (
          <Row label="Listing fee" value="Free" highlight styles={styles} />
        ) : null}
        {creditCost > 0 && !subscriptionActive ? (
          <Row label="Credits needed" value={String(creditCost)} styles={styles} />
        ) : null}
        {creditsAvailable > 0 && !subscriptionActive ? (
          <Row label="Your credits" value={String(creditsAvailable)} styles={styles} />
        ) : null}
      </View>

      {creditCost > 0 && !subscriptionActive && !hasEnoughCredits ? (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            {creditsAvailable > 0
              ? `You have ${creditsAvailable} credits but this listing needs ${creditCost}. Buy more or pay with M-Pesa.`
              : `You have 0 credits but this listing needs ${creditCost}. Buy credits or pay with M-Pesa.`}
          </Text>
        </View>
      ) : null}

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

function Row({ label, value, highlight, styles }: { label: string; value: string; highlight?: boolean; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, highlight && styles.valueHighlight]}>{value}</Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[3] },
  heading: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[4],
    gap: spacing[2],
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: spacing[3] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: c.textSecondary },
  value: { fontSize: typography.bodySm, color: c.text, textAlign: "right", flex: 1 },
  valueHighlight: { fontWeight: "700", color: c.primary },
  warningBox: {
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: c.warningBg,
  },
  warningText: { fontSize: typography.bodySm, color: c.warningText },
  messageBox: {
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: c.warningBg,
  },
  messageText: { fontSize: typography.bodySm, color: c.warningText },
  statusRow: {
    padding: spacing[3],
    borderRadius: radius.md,
    backgroundColor: c.infoBg,
    alignItems: "center",
  },
  statusText: { fontSize: typography.bodySm, fontWeight: "600", color: c.infoText },
  successRow: { backgroundColor: c.successBg },
  successText: { color: c.successText },
  errorRow: { backgroundColor: c.errorBg },
  errorText: { color: c.errorText },
});