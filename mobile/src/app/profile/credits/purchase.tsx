import { StyleSheet, View, Text, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useState, useCallback, useEffect, useRef } from "react";
import { spacing, typography, radius, layout, shadows, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { PaymentStatusPoller } from "@/components/profile/payment-status-poller";
import { useInitiatePayment, usePaymentStatus } from "@/lib/query/hooks/use-payment";
import { useCreditPackages } from "@/lib/query/hooks/use-credit-packages";
import { EmptyState, ErrorState, LoadingState } from "@/components/primitives/states";
import type { CreditPackage } from "@/types/payment.types";

type PurchaseState = "selecting" | "initiating" | "polling" | "done" | "failed";

export default function PurchaseCreditsScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const [selectedPackage, setSelectedPackage] = useState<CreditPackage | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const handledRef = useRef(false);

  const initiatePaymentMutation = useInitiatePayment();
  const paymentStatus = usePaymentStatus(paymentId);
  const creditPackagesQuery = useCreditPackages();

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
    if (!selectedPackage) {
      Alert.alert("Select a bundle", "Please choose a credit package to purchase");
      return;
    }
    handledRef.current = false;
    initiatePaymentMutation.mutate(
      // Send the real credit_package_id (UUID) — the backend resolves the
      // bracket-eligible package, validates eligibility again server-side, and
      // charges pkg.price. The legacy credit_bundle_id slug path is no longer
      // used.
      { credit_package_id: selectedPackage.id, feeAmount: selectedPackage.price },
      {
        onSuccess: (result) => {
          setPaymentId(result.paymentId);
        },
        onError: (err: Error) => {
          Alert.alert("Payment failed", err.message);
        },
      },
    );
  }, [selectedPackage, initiatePaymentMutation]);

  const handleRetry = useCallback(() => {
    setPaymentId(null);
    handledRef.current = false;
  }, []);

  const isInteracting = purchaseState === "initiating" || purchaseState === "polling";

  if (creditPackagesQuery.isLoading) {
    return (
      <View style={styles.center}>
        <LoadingState label="Loading credit packages..." />
      </View>
    );
  }

  if (creditPackagesQuery.isError) {
    return (
      <View style={styles.center}>
        <ErrorState
          title="Could not load packages"
          message={creditPackagesQuery.error?.message}
          onRetry={() => creditPackagesQuery.refetch()}
        />
      </View>
    );
  }

  const packages = creditPackagesQuery.data ?? [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Buy Credits</Text>
      <Text style={styles.subtitle}>Choose a credit package to purchase</Text>

      {packages.length === 0 ? (
        <EmptyState
          title="No packages available"
          message="Credit packages for your account type are not configured yet."
        />
      ) : (
        <View style={styles.bundleList}>
          {packages.map((pkg) => {
            const selected = selectedPackage?.id === pkg.id;
            const isPopular = pkg.sort_order === 2;
            return (
              <Pressable
                key={pkg.id}
                style={[styles.bundleCard, selected && styles.bundleCardActive]}
                onPress={() => !isInteracting && setSelectedPackage(pkg)}
                disabled={isInteracting}
              >
                <View style={styles.bundleInfo}>
                  <Text style={[styles.bundleLabel, selected && styles.bundleLabelActive]}>
                    {pkg.display_name}
                  </Text>
                  <Text style={styles.bundlePrice}>
                    {pkg.credits} credits · {pkg.currency} {pkg.price.toLocaleString()}
                  </Text>
                </View>
                {isPopular ? (
                  <View style={styles.popularBadge}>
                    <Text style={styles.popularText}>Popular</Text>
                  </View>
                ) : null}
                <View style={[styles.radio, selected && styles.radioActive]} />
              </Pressable>
            );
          })}
        </View>
      )}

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
            disabled={!selectedPackage || initiatePaymentMutation.isPending}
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

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], gap: spacing[4] },
  center: { flex: 1, backgroundColor: c.ivory, alignItems: "center", justifyContent: "center" },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: c.primary },
  subtitle: { fontSize: typography.body, color: c.textSecondary, marginBottom: spacing[2] },
  bundleList: { gap: spacing[2] },
  bundleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
  },
  bundleCardActive: {
    borderColor: c.primary,
    backgroundColor: c.secondaryLight,
    ...shadows.sm,
  },
  bundleInfo: { flex: 1, gap: 2 },
  bundleLabel: { fontSize: typography.body, fontWeight: "600", color: c.text },
  bundleLabelActive: { color: c.primary },
  bundlePrice: { fontSize: typography.bodySm, color: c.textSecondary },
  popularBadge: {
    backgroundColor: c.copper,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  popularText: { fontSize: typography.metadata, fontWeight: "700", color: c.surface },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: c.border,
  },
  radioActive: { borderColor: c.primary, backgroundColor: c.primary },
  actionRow: { marginTop: spacing[4] },
});