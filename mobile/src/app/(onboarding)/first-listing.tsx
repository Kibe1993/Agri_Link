import { StyleSheet, View, Text, Pressable, ScrollView, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { useCompleteListingContext } from "@/lib/query/hooks/use-onboarding";
import {
  listingContextOnboardingSchema,
  type ListingContextOnboardingInput,
  type MarketplaceActivity,
  type ParticipationMode,
} from "@/schemas/onboarding-listing.schema";

const ACTIVITY_OPTIONS: { value: MarketplaceActivity; label: string; description: string }[] = [
  { value: "sell_produce", label: "Sell Produce", description: "Crops, fruits, vegetables" },
  { value: "sell_livestock", label: "Sell Livestock", description: "Cattle, goats, poultry" },
  { value: "sell_inputs", label: "Sell Inputs", description: "Seeds, fertiliser, tools" },
  { value: "offer_services", label: "Offer Services", description: "Training, consulting, vet" },
  { value: "sell_equipment", label: "Sell Equipment", description: "Tractors, machinery" },
  { value: "buy_produce", label: "Buy Produce", description: "Source from farmers" },
  { value: "other", label: "Other", description: "Something else" },
];

const PARTICIPATION_MODES: { value: ParticipationMode; label: string; description: string }[] = [
  { value: "individual", label: "Individual", description: "Personal account" },
  { value: "business", label: "Business", description: "Registered business" },
];

type FormValues = ListingContextOnboardingInput;

export default function FirstListingOnboardingScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const listingContextMutation = useCompleteListingContext();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(listingContextOnboardingSchema),
    defaultValues: {
      activities: [],
      participation_mode: "individual",
    },
  });

  const selectedActivities = watch("activities");

  const onSubmit = useCallback(
    (data: FormValues) => {
      listingContextMutation.mutate(data, {
        onSuccess: () => {
          Alert.alert("Onboarding complete", "You're ready to create your first listing.", [
            { text: "Create listing", onPress: () => router.replace("/(tabs)/create") },
          ]);
        },
        onError: (err: Error) => {
          Alert.alert("Onboarding failed", err.message);
        },
      });
    },
    [listingContextMutation, router],
  );

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
      <Text style={styles.title}>Listing Context</Text>
      <Text style={styles.subtitle}>
        Tell us about your marketplace activity to classify your account
      </Text>

      <View style={styles.section}>
        <Text style={styles.label}>What activities will you do? *</Text>
        <Text style={styles.hint}>Select at least one</Text>
        <Controller
          control={control}
          name="activities"
          render={({ field: { value, onChange } }) => (
            <View style={styles.optionList}>
              {ACTIVITY_OPTIONS.map((opt) => {
                const selected = value.includes(opt.value);
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.optionCard, selected && styles.optionCardActive]}
                    onPress={() => {
                      if (selected) {
                        onChange(value.filter((v) => v !== opt.value));
                      } else {
                        onChange([...value, opt.value]);
                      }
                    }}
                  >
                    <View style={styles.optionHeader}>
                      <View style={[styles.checkbox, selected && styles.checkboxActive]} />
                      <Text style={[styles.optionLabel, selected && styles.optionLabelActive]}>
                        {opt.label}
                      </Text>
                    </View>
                    <Text style={styles.optionDescription}>{opt.description}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
        {errors.activities ? (
          <Text style={styles.errorText}>{errors.activities.message?.toString()}</Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>How will you participate? *</Text>
        <Controller
          control={control}
          name="participation_mode"
          render={({ field: { value, onChange } }) => (
            <View style={styles.modeRow}>
              {PARTICIPATION_MODES.map((opt) => {
                const selected = value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.modeCard, selected && styles.modeCardActive]}
                    onPress={() => onChange(opt.value)}
                  >
                    <Text style={[styles.modeLabel, selected && styles.modeLabelActive]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.modeDescription}>{opt.description}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
        {errors.participation_mode ? (
          <Text style={styles.errorText}>{errors.participation_mode.message}</Text>
        ) : null}
      </View>

      {selectedActivities.length > 0 ? (
        <View style={styles.summary}>
          <Text style={styles.summaryText}>
            {selectedActivities.length} activit{selectedActivities.length === 1 ? "y" : "ies"} selected
          </Text>
        </View>
      ) : null}

      <View style={styles.submitRow}>
        <Button
          label="Continue to listing"
          onPress={handleSubmit(onSubmit)}
          disabled={listingContextMutation.isPending}
          fullWidth
        />
      </View>
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[4] },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: c.primary },
  subtitle: { fontSize: typography.body, color: c.textSecondary, marginBottom: spacing[2] },
  section: { gap: spacing[1] },
  label: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.text,
  },
  hint: {
    fontSize: typography.metadata,
    color: c.textSecondary,
  },
  optionList: { gap: spacing[2] },
  optionCard: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    padding: spacing[3],
    backgroundColor: c.surface,
    gap: spacing[1],
  },
  optionCardActive: {
    borderColor: c.primary,
    backgroundColor: c.secondaryLight,
  },
  optionHeader: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  checkboxActive: {
    borderColor: c.primary,
    backgroundColor: c.primary,
  },
  optionLabel: {
    fontSize: typography.body,
    fontWeight: "600",
    color: c.text,
  },
  optionLabelActive: { color: c.primary },
  optionDescription: {
    fontSize: typography.metadata,
    color: c.textSecondary,
  },
  modeRow: { flexDirection: "row", gap: spacing[3] },
  modeCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    padding: spacing[3],
    backgroundColor: c.surface,
    gap: spacing[1],
    minHeight: layout.touchTargetMin,
    justifyContent: "center",
  },
  modeCardActive: {
    borderColor: c.primary,
    backgroundColor: c.secondaryLight,
  },
  modeLabel: {
    fontSize: typography.body,
    fontWeight: "700",
    color: c.text,
    textAlign: "center",
  },
  modeLabelActive: { color: c.primary },
  modeDescription: {
    fontSize: typography.metadata,
    color: c.textSecondary,
    textAlign: "center",
  },
  summary: {
    padding: spacing[2],
    borderRadius: radius.md,
    backgroundColor: c.secondaryLight,
  },
  summaryText: {
    fontSize: typography.metadata,
    color: c.primary,
    fontWeight: "600",
    textAlign: "center",
  },
  errorText: { fontSize: typography.metadata, color: c.error, marginTop: 2 },
  submitRow: { marginTop: spacing[4] },
});