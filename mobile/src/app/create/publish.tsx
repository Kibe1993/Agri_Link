import { StyleSheet, View, Text, Pressable, ScrollView, Alert, TextInput } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useCallback, useEffect, useRef } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { PublishSummary } from "@/components/create/publish-summary";
import { PhoneNumberPrompt } from "@/components/phone-number-prompt";
import { useListing, usePublishListing } from "@/lib/query/hooks/use-listing";
import { usePaymentStatus } from "@/lib/query/hooks/use-payment";
import { useMyCreditBalance } from "@/lib/query/hooks/use-profile";
import { useAuth } from "@clerk/expo";
import type { PublishResult } from "@/types/listing.types";

type PublishState = "idle" | "publishing" | "pending" | "active" | "failed" | "insufficient_credits";

export default function PublishScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const params = useLocalSearchParams<{ id?: string; creditCost?: string; creditsAvailable?: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const listingId = params.id ?? null;

  const { userId } = useAuth();
  const { data: listing } = useListing(listingId ?? "");
  const publishMutation = usePublishListing();
  const creditBalanceQuery = useMyCreditBalance(userId ?? null);

  const creditCost = params.creditCost ? Number(params.creditCost) : 0;
  const creditsAvailable = creditBalanceQuery.data?.balance ?? (params.creditsAvailable ? Number(params.creditsAvailable) : 0);
  const hasEnoughCredits = creditsAvailable >= creditCost && creditCost > 0;
  const [paymentMethod, setPaymentMethod] = useState<"mpesa" | "credit">(
    hasEnoughCredits ? "credit" : "mpesa",
  );

  const [publishResult, setPublishResult] = useState<PublishResult | null>(null);
  const [needsPhoneNumber, setNeedsPhoneNumber] = useState(false);
  const [overridePhone, setOverridePhone] = useState("");
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const handledRef = useRef(false);

  const paymentStatus = usePaymentStatus(paymentId);

  const publishState: PublishState = (() => {
    if (publishMutation.isPending) return "publishing";
    if (!publishResult) return "idle";
    if (publishResult.status === "active") return "active";
    const payment = paymentStatus.data;
    if (!payment) return "pending";
    if (payment.status === "successful" && payment.fulfilment_status === "fulfilled") return "active";
    if (payment.status === "failed" || payment.status === "cancelled" || payment.status === "reversed") return "failed";
    return "pending";
  })();

  useEffect(() => {
    if (handledRef.current) return;
    if (publishState === "active" && listingId) {
      handledRef.current = true;
      const message = publishResult?.status === "active" ? publishResult.message : "Your listing is now live.";
      Alert.alert("Published", message, [
        { text: "View listing", onPress: () => router.replace(`/listing/${listingId}`) },
      ]);
    } else if (publishState === "failed") {
      handledRef.current = true;
      const payment = paymentStatus.data;
      const reason = payment?.failure_reason ?? payment?.status ?? "Payment failed";
      Alert.alert("Payment failed", reason);
    }
  }, [publishState, listingId, router, publishResult, paymentStatus.data]);

  const handlePublish = useCallback((phoneOverride?: string) => {
    if (!listingId) {
      Alert.alert("Error", "No listing to publish");
      return;
    }
    handledRef.current = false;
    const input: { useCredit?: boolean; phone_number?: string } = {};
    if (paymentMethod === "credit" && hasEnoughCredits) {
      input.useCredit = true;
    }
    const phone = phoneOverride ?? overridePhone.trim();
    if (phone) input.phone_number = phone;
    publishMutation.mutate(
      { id: listingId, input },
      {
        onSuccess: (result) => {
          setPublishResult(result);
          if (result.status === "pending") {
            setPaymentId(result.paymentId);
          }
        },
        onError: (err: Error) => {
          if (/phone number/i.test(err.message)) {
            setNeedsPhoneNumber(true);
            return;
          }
          // Every publish error is actionable: the user can always either buy
          // credits or pay with M-Pesa. Show both options so the user is never
          // stuck staring at a dead-end error.
          const statusCode = (err as Error & { statusCode?: number }).statusCode;
          const title = statusCode === 402 ? "Insufficient credits" : "Publish failed";
          const needText = creditCost > 0
            ? `You need ${creditCost} credit${creditCost !== 1 ? "s" : ""} but have ${creditsAvailable}. `
            : "";
          Alert.alert(
            title,
            `${needText}${err.message}`,
            [
              { text: "Buy credits", onPress: () => router.push("/profile/credits/purchase") },
              { text: "Use M-Pesa", onPress: () => setPaymentMethod("mpesa") },
              { text: "Cancel", style: "cancel" },
            ],
          );
        },
      },
    );
  }, [listingId, publishMutation, overridePhone, router, paymentMethod, hasEnoughCredits, creditCost, creditsAvailable]);

  const handleRetry = useCallback(() => {
    setPublishResult(null);
    setPaymentId(null);
    handledRef.current = false;
  }, []);

  if (!listingId) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No listing ID provided.</Text>
      </View>
    );
  }

  const fee = publishResult?.status === "pending" ? publishResult.fee : null;
  const customerMessage = publishResult?.status === "pending" ? publishResult.customerMessage : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[8] }]}>
      <Text style={styles.title}>Publish Listing</Text>
      <Text style={styles.subtitle}>Review and publish your listing</Text>

      {listing ? (
        <PublishSummary
          title={listing.title}
          price={listing.price}
          priceUnit={listing.price_unit}
          categoryName={listing.category?.name ?? null}
          fee={fee}
          status={publishState}
          customerMessage={customerMessage}
          creditCost={creditCost}
          creditsAvailable={creditsAvailable}
        />
      ) : (
        <Text style={styles.loadingText}>Loading listing...</Text>
      )}

      {publishState === "idle" && creditCost > 0 ? (
        <View style={styles.paymentChoice}>
          <Text style={styles.sectionLabel}>Payment method</Text>
          <Pressable
            style={[styles.optionRow, paymentMethod === "credit" && styles.optionRowActive]}
            onPress={() => setPaymentMethod("credit")}
          >
            <View style={[styles.checkbox, paymentMethod === "credit" && styles.checkboxActive]} />
            <View style={styles.optionInfo}>
              <Text style={styles.optionLabel}>Use {creditCost} credit{creditCost !== 1 ? "s" : ""}</Text>
              <Text style={styles.optionDescription}>{creditsAvailable} available</Text>
            </View>
          </Pressable>
          {paymentMethod === "credit" && !hasEnoughCredits ? (
            <Button
              label={`Buy ${creditCost - creditsAvailable > 0 ? creditCost - creditsAvailable : creditCost} credits`}
              onPress={() => router.push("/profile/credits/purchase")}
              variant="outline"
              fullWidth
            />
          ) : null}
          <Pressable
            style={[styles.optionRow, paymentMethod === "mpesa" && styles.optionRowActive]}
            onPress={() => setPaymentMethod("mpesa")}
          >
            <View style={[styles.checkbox, paymentMethod === "mpesa" && styles.checkboxActive]} />
            <View style={styles.optionInfo}>
              <Text style={styles.optionLabel}>Pay with M-Pesa</Text>
              <Text style={styles.optionDescription}>KES {fee ?? creditCost * 10}</Text>
            </View>
          </Pressable>
        </View>
      ) : null}

      {needsPhoneNumber ? (
        <PhoneNumberPrompt
          onSaved={(phoneNumber) => {
            setNeedsPhoneNumber(false);
            handlePublish(phoneNumber);
          }}
        />
      ) : null}

      {publishState === "idle" && paymentMethod === "mpesa" ? (
        <View style={styles.phoneSection}>
          <Text style={styles.phoneLabel}>M-Pesa phone number (optional)</Text>
          <Text style={styles.phoneHint}>
            Leave blank to use your profile number. Enter a different number to receive the M-Pesa prompt on it.
          </Text>
          <TextInput
            style={styles.phoneInput}
            placeholder="e.g. 254712345678"
            placeholderTextColor={colors.textSecondary}
            value={overridePhone}
            onChangeText={setOverridePhone}
            keyboardType="phone-pad"
          />
        </View>
      ) : null}

      <View style={styles.actionRow}>
        {publishState === "failed" ? (
          <Button label="Retry" onPress={handleRetry} variant="outline" fullWidth />
        ) : null}
        {publishState === "idle" && paymentMethod === "credit" && !hasEnoughCredits ? (
          <Button
            label="Buy credits"
            onPress={() => router.push("/profile/credits/purchase")}
            fullWidth
          />
        ) : null}
        {publishState === "idle" && (paymentMethod === "mpesa" || hasEnoughCredits) ? (
          <Button
            label="Publish"
            onPress={handlePublish}
            disabled={publishMutation.isPending}
            fullWidth
          />
        ) : null}
        {publishState === "publishing" ? (
          <Button label="Publishing..." onPress={() => undefined} disabled fullWidth />
        ) : null}
        {publishState === "pending" ? (
          <Button label="Waiting for payment..." onPress={() => undefined} disabled fullWidth />
        ) : null}
        {publishState === "active" ? (
          <Button
            label="View listing"
            onPress={() => router.replace(`/listing/${listingId}`)}
            fullWidth
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[4] },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: c.primary },
  subtitle: { fontSize: typography.body, color: c.textSecondary, marginBottom: spacing[2] },
  loadingText: { fontSize: typography.body, color: c.textSecondary, textAlign: "center", padding: spacing[4] },
  errorText: { fontSize: typography.body, color: c.error, textAlign: "center", padding: spacing[4] },
  paymentChoice: { gap: spacing[2], marginTop: spacing[2] },
  sectionLabel: { fontSize: typography.bodySm, fontWeight: "600", color: c.text },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
  },
  optionRowActive: { borderColor: c.primary, backgroundColor: c.secondaryLight },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: c.border,
  },
  checkboxActive: { borderColor: c.primary, backgroundColor: c.primary },
  optionInfo: { flex: 1, gap: 2 },
  optionLabel: { fontSize: typography.body, fontWeight: "600", color: c.text },
  optionDescription: { fontSize: typography.metadata, color: c.textSecondary },
  phoneSection: { gap: spacing[2], marginTop: spacing[3], padding: spacing[3], borderWidth: 1, borderColor: c.border, borderRadius: radius.md, backgroundColor: c.surface },
  phoneLabel: { fontSize: typography.bodySm, fontWeight: "600", color: c.text },
  phoneHint: { fontSize: typography.metadata, color: c.textSecondary, lineHeight: typography.metadata * 1.4 },
  phoneInput: { borderWidth: 1, borderColor: c.border, borderRadius: radius.md, paddingHorizontal: spacing[4], paddingVertical: spacing[3], fontSize: typography.body, color: c.text, backgroundColor: c.surface },
  actionRow: { marginTop: spacing[4] },
});