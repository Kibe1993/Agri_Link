import { StyleSheet, View, Text, Pressable, ScrollView, TextInput, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useState, useCallback } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { Button } from "@/components/primitives/button";
import { useCounties, useLocalities } from "@/lib/query/hooks/use-counties";
import { useSimplifiedOnboarding } from "@/lib/query/hooks/use-onboarding";
import {
  progressiveOnboardingSchema,
  type ProgressiveOnboardingInput,
} from "@/schemas/onboarding.schema";


const CAPABILITY_OPTIONS: { value: ProgressiveOnboardingInput["capabilities"][number]; label: string }[] = [
  { value: "buyer", label: "Buyer" },
  { value: "individual_seller", label: "Individual Seller" },
  { value: "business_seller", label: "Business Seller" },
  { value: "service_provider", label: "Service Provider" },
  { value: "supplier", label: "Supplier" },
  { value: "institution_representative", label: "Institution Rep" },
];

const ACCOUNT_TYPES: { value: "individual" | "business" | "service_provider"; label: string }[] = [
  { value: "individual", label: "Individual" },
  { value: "business", label: "Business" },
  { value: "service_provider", label: "Service Provider" },
];

type FormValues = ProgressiveOnboardingInput;

export default function ProfileOnboardingScreen() {
  const router = useRouter();
  const { data: counties } = useCounties();
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null);
  const { data: localities } = useLocalities(selectedCounty);
  const onboardingMutation = useSimplifiedOnboarding();

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(progressiveOnboardingSchema),
    defaultValues: {
      capabilities: ["buyer"],
      full_name: "",
      phone_number: "",
      county_id: "",
      account_type: "individual",
      business: null,
    },
  });

  const accountType = watch("account_type");
  const capabilities = watch("capabilities");

  const onSubmit = useCallback(
    (data: FormValues) => {
      onboardingMutation.mutate(data, {
        onSuccess: () => {
          Alert.alert("Profile complete", "Your profile has been saved.", [
            { text: "Continue", onPress: () => router.replace("/(tabs)") },
          ]);
        },
        onError: (err: Error) => {
          Alert.alert("Onboarding failed", err.message);
        },
      });
    },
    [onboardingMutation, router],
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Complete Your Profile</Text>
      <Text style={styles.subtitle}>Tell us about yourself to get started</Text>

      <View style={styles.section}>
        <Text style={styles.label}>What do you want to do?</Text>
        <Controller
          control={control}
          name="capabilities"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chipRow}>
              {CAPABILITY_OPTIONS.map((opt) => {
                const selected = value.includes(opt.value);
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => {
                      if (selected) {
                        onChange(value.filter((v) => v !== opt.value));
                      } else {
                        onChange([...value, opt.value]);
                      }
                    }}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
        {errors.capabilities ? (
          <Text style={styles.errorText}>{errors.capabilities.message?.toString()}</Text>
        ) : null}
      </View>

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
        <Text style={styles.label}>Email (optional)</Text>
        <Controller
          control={control}
          name="email"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value ?? ""}
              onChangeText={onChange}
              placeholder="you@example.com"
              placeholderTextColor={colors.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          )}
        />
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

      <View style={styles.section}>
        <Text style={styles.label}>Account type</Text>
        <Controller
          control={control}
          name="account_type"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chipRow}>
              {ACCOUNT_TYPES.map((opt) => {
                const selected = value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => onChange(opt.value)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      {accountType === "business" ? (
        <View style={styles.section}>
          <Text style={styles.label}>Business name *</Text>
          <Controller
            control={control}
            name="business"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                value={value?.business_name ?? ""}
                onChangeText={(v) => onChange({ ...(value ?? {}), business_name: v })}
                placeholder="Business name"
                placeholderTextColor={colors.textSecondary}
              />
            )}
          />
        </View>
      ) : null}

      {accountType === "service_provider" ? (
        <View style={styles.section}>
          <Text style={styles.label}>Specialisation *</Text>
          <Controller
            control={control}
            name="specialisation"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                value={value ?? ""}
                onChangeText={onChange}
                placeholder="e.g. Veterinary services"
                placeholderTextColor={colors.textSecondary}
              />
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[3] },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: colors.primary },
  subtitle: { fontSize: typography.body, color: colors.textSecondary, marginBottom: spacing[2] },
  section: { gap: spacing[1] },
  label: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: colors.text,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.body,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: layout.touchTargetMin,
  },
  chipScroll: { flexGrow: 0 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: 36,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: typography.bodySm, color: colors.text, fontWeight: "500" },
  chipTextActive: { color: colors.surface, fontWeight: "600" },
  errorText: { fontSize: typography.metadata, color: colors.error, marginTop: 2 },
  submitRow: { marginTop: spacing[4] },
});