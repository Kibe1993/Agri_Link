import { StyleSheet, View, Text, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useState, useCallback, useEffect, useRef } from "react";
import { colors, spacing, typography, radius, layout, shadows } from "@/styles/tokens";
import { Button } from "@/components/primitives/button";
import { PaymentStatusPoller } from "@/components/profile/payment-status-poller";
import { useInitiatePayment, usePaymentStatus } from "@/lib/query/hooks/use-payment";

type CreditBundle = {
  id: string;
  credits: number;
  price: number;
  label: string;
  popular?: boolean;
};

const CREDIT_BUNDLES: CreditBundle[] = [
  { id: "bundle-5", credits: 5, price: 250, label: "5 Credits" },
  { id: "bundle-10", credits: 10, price: 450, label: "10 Credits", popular: true },
  { id: "bundle-20", credits: 20, price: 800, label: "20 Credits" },
  { id: "bundle-50", credits: 50, price: 1800, label: "50 Credits" },
];

type PurchaseState = "selecting" | "initiating" | "polling" | "done" | "failed";

export default function PurchaseCreditsScreen() {
  const router = useRouter();
  const [selectedBundle, setSelectedBundle] = useState<CreditBundle | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const handledRef = useRef(false);

  const initiatePaymentMutation = useInitiatePayment();
  const paymentStatus = usePaymentStatus(paymentId);

  const purchaseState: PurchaseState = (() => {
    if (initiatePaymentMutation.isPending) return "initiating";
    if (!paymentId) return "selecting";
    const payment = paymentStatus.data;
    if (!payment) return "polling";
    if (payment.status === "successful" && payment.fulfilment_status === "fulfilled") return "done";
    if (payment.status === "failed" || payment.status === "cancelled" || payment.status === "reversed") return "failed";
    return "polling";
  })();

  useEffect(() => {
    if (handledRef.current) return;
    if (purchaseState === "done") {
      handledRef.current = true;
      Alert.alert("Success", "Credits have been added to your account.", [
        { text: "View credits", onPress: () => router.replace("/profile/credits") },
      ]);
    } else if (purchaseState === "failed") {
      handledRef.current = true;
      const payment = paymentStatus.data;
      Alert.alert("Payment failed", payment?.failure_reason ?? payment?.status ?? "Payment failed");
    }
  }, [purchaseState, paymentStatus.data, router]);

  const handlePurchase = useCallback(() => {
    if (!selectedBundle) {
      Alert.alert("Select a bundle", "Please choose a credit bundle to purchase");
      return;
    }
    handledRef.current = false;
    initiatePaymentMutation.mutate(
      { credit_bundle_id: selectedBundle.id, feeAmount: selectedBundle.price },
      {
        onSuccess: (result) => {
          setPaymentId(result.paymentId);
        },
        onError: (err: Error) => {
          Alert.alert("Payment failed", err.message);
        },
      },
    );
  }, [selectedBundle, initiatePaymentMutation]);

  const handleRetry = useCallback(() => {
    setPaymentId(null);
    handledRef.current = false;
  }, []);

  const isInteracting = purchaseState === "initiating" || purchaseState === "polling";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Buy Credits</Text>
      <Text style={styles.subtitle}>Choose a credit bundle to purchase</Text>

      <View style={styles.bundleList}>
        {CREDIT_BUNDLES.map((bundle) => {
          const selected = selectedBundle?.id === bundle.id;
          return (
            <Pressable
              key={bundle.id}
              style={[styles.bundleCard, selected && styles.bundleCardActive]}
              onPress={() => !isInteracting && setSelectedBundle(bundle)}
              disabled={isInteracting}
            >
              <View style={styles.bundleInfo}>
                <Text style={[styles.bundleLabel, selected && styles.bundleLabelActive]}>
                  {bundle.label}
                </Text>
                <Text style={styles.bundlePrice}>KES {bundle.price.toLocaleString()}</Text>
              </View>
              {bundle.popular ? (
                <View style={styles.popularBadge}>
                  <Text style={styles.popularText}>Popular</Text>
                </View>
              ) : null}
              <View style={[styles.radio, selected && styles.radioActive]} />
            </Pressable>
          );
        })}
      </View>

      {purchaseState === "polling" || purchaseState === "done" || purchaseState === "failed" ? (
        <PaymentStatusPoller
          payment={paymentStatus.data ?? null}
          isPolling={purchaseState === "polling"}
        />
      ) : null}

      <View style={styles.actionRow}>
        {purchaseState === "selecting" ? (
          <Button
            label="Purchase"
            onPress={handlePurchase}
            disabled={!selectedBundle || initiatePaymentMutation.isPending}
            fullWidth
          />
        ) : null}
        {purchaseState === "initiating" ? (
          <Button label="Initiating payment..." onPress={() => undefined} disabled fullWidth />
        ) : null}
        {purchaseState === "polling" ? (
          <Button label="Waiting for confirmation..." onPress={() => undefined} disabled fullWidth />
        ) : null}
        {purchaseState === "failed" ? (
          <Button label="Retry" onPress={handleRetry} variant="outline" fullWidth />
        ) : null}
        {purchaseState === "done" ? (
          <Button
            label="View credits"
            onPress={() => router.replace("/profile/credits")}
            fullWidth
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], gap: spacing[4] },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: colors.primary },
  subtitle: { fontSize: typography.body, color: colors.textSecondary, marginBottom: spacing[2] },
  bundleList: { gap: spacing[2] },
  bundleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    minHeight: layout.touchTargetMin,
  },
  bundleCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.secondaryLight,
    ...shadows.sm,
  },
  bundleInfo: { flex: 1, gap: 2 },
  bundleLabel: { fontSize: typography.body, fontWeight: "600", color: colors.text },
  bundleLabelActive: { color: colors.primary },
  bundlePrice: { fontSize: typography.bodySm, color: colors.textSecondary },
  popularBadge: {
    backgroundColor: colors.copper,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  popularText: { fontSize: typography.metadata, fontWeight: "700", color: colors.surface },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  radioActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  actionRow: { marginTop: spacing[4] },
});