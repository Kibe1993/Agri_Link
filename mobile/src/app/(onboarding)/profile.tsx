import { StyleSheet, View, Text, Pressable, ScrollView, TextInput, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useState, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { useCounties, useLocalities } from "@/lib/query/hooks/use-counties";
import { useSimplifiedOnboarding } from "@/lib/query/hooks/use-onboarding";
import {
  progressiveOnboardingSchema,
  type ProgressiveOnboardingInput,
} from "@/schemas/onboarding.schema";


type FormValues = ProgressiveOnboardingInput;

export default function ProfileOnboardingScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { data: counties } = useCounties();
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null);
  const { data: localities } = useLocalities(selectedCounty);
  const onboardingMutation = useSimplifiedOnboarding();

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(progressiveOnboardingSchema),
    defaultValues: {
      full_name: "",
      phone_number: "",
      county_id: "",
    },
  });

  const onSubmit = useCallback(
    (data: FormValues) => {
      onboardingMutation.mutate(data, {
        onSuccess: () => {
          // NF-02 fix (revised): Navigate to home after profile completion,
          // matching the web flow (SimplifiedOnboardingForm → router.push("/")).
          // The listing-context onboarding (Stage 3) is only triggered when
          // the user taps "Create" and the onboarding gate detects
          // first_listing_onboarding_completed === false.
          router.replace("/(tabs)");
        },
        onError: (err: Error) => {
          Alert.alert("Onboarding failed", err.message);
        },
      });
    },
    [onboardingMutation, router],
  );

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
      <Text style={styles.title}>Complete Your Profile</Text>
      <Text style={styles.subtitle}>Tell us about yourself to get started</Text>

      <View style={styles.section}>
        <Text style={styles.label}>Full name *</Text>
        <Controller
          control={control}
          name="full_name"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder="e.g. Jane Wanjiku"
              placeholderTextColor={colors.textSecondary}
            />
          )}
        />
        {errors.full_name ? <Text style={styles.errorText}>{errors.full_name.message}</Text> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Phone number *</Text>
        <Controller
          control={control}
          name="phone_number"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder="07XX XXX XXX"
              placeholderTextColor={colors.textSecondary}
              keyboardType="phone-pad"
            />
          )}
        />
        {errors.phone_number ? <Text style={styles.errorText}>{errors.phone_number.message}</Text> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>County *</Text>
        <Controller
          control={control}
          name="county_id"
          render={({ field: { value, onChange } }) => (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              <View style={styles.chipRow}>
                {(counties ?? []).map((c) => {
                  const selected = value === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.chip, selected && styles.chipActive]}
                      onPress={() => {
                        onChange(c.id);
                        setSelectedCounty(c.id);
                      }}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                        {c.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          )}
        />
        {errors.county_id ? <Text style={styles.errorText}>{errors.county_id.message}</Text> : null}
      </View>

      {selectedCounty && localities && localities.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.label}>Locality (optional)</Text>
          <Controller
            control={control}
            name="locality"
            render={({ field: { value, onChange } }) => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                <View style={styles.chipRow}>
                  {localities.map((l) => {
                    const selected = value === l.name;
                    return (
                      <Pressable
                        key={l.id}
                        style={[styles.chip, selected && styles.chipActive]}
                        onPress={() => onChange(selected ? null : l.name)}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                          {l.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          />
        </View>
      ) : null}

      <View style={styles.submitRow}>
        <Button
          label="Complete profile"
          onPress={handleSubmit(onSubmit)}
          disabled={onboardingMutation.isPending}
          fullWidth
        />
      </View>
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[3] },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: c.primary },
  subtitle: { fontSize: typography.body, color: c.textSecondary, marginBottom: spacing[2] },
  section: { gap: spacing[1] },
  label: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.text,
  },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
  },
  chipScroll: { flexGrow: 0 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    minHeight: 36,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontSize: typography.bodySm, color: c.text, fontWeight: "500" },
  chipTextActive: { color: c.surface, fontWeight: "600" },
  errorText: { fontSize: typography.metadata, color: c.error, marginTop: 2 },
  submitRow: { marginTop: spacing[4] },
});