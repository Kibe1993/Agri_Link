import { StyleSheet, View, Text, Pressable, ScrollView, TextInput, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useCallback, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { Button } from "@/components/primitives/button";
import { WizardProgress } from "@/components/create/wizard-progress";
import { MediaStep } from "@/components/create/media-step";
import { useCategories } from "@/lib/query/hooks/use-categories";
import { useCreateDraft } from "@/lib/query/hooks/use-listing";
import { useCounties, useLocalities } from "@/lib/query/hooks/use-counties";
import {
  wizardFormSchema,
  type WizardFormValues,
  CONDITION_OPTIONS,
} from "@/schemas/create-listing.schema";
import type { ListingType } from "@/types/category.types";

const TOTAL_STEPS = 4;
const PRICE_UNITS = ["kg", "bag", "crate", "litre", "piece", "dozen", "tonne", "bunch"];
const QUANTITY_UNITS = ["kg", "bag", "crate", "litre", "piece", "dozen", "tonne", "bunch"];

export default function CreateWizardScreen() {
  const params = useLocalSearchParams<{ step?: string; category?: string }>();
  const router = useRouter();
  const initialStep = params.step ? parseInt(params.step, 10) : 0;
  const categoryType = (params.category ?? "produce") as ListingType;

  const [step, setStep] = useState<number>(Math.min(Math.max(initialStep, 0), TOTAL_STEPS - 1));
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null);

  const { data: categories } = useCategories();
  const { data: counties } = useCounties();
  const { data: localities } = useLocalities(selectedCounty);
  const createDraftMutation = useCreateDraft();

  const filteredCategories = useMemo(
    () => (categories ?? []).filter((c) => c.listing_type === categoryType && c.is_active),
    [categories, categoryType],
  );

  const {
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<WizardFormValues>({
    resolver: zodResolver(wizardFormSchema),
    defaultValues: {
      category_id: "",
      title: "",
      description: "",
      price: 0,
      price_unit: "kg",
      quantity_available: null,
      quantity_unit: "kg",
      condition: "not_applicable",
      contact_preferences: { telephone: true, whatsapp: true },
      media_uris: [],
    },
    mode: "onChange",
  });

  const watchedCategoryId = watch("category_id");
  const watchedMediaUris = watch("media_uris");
  const selectedCategory = useMemo(
    () => filteredCategories.find((c) => c.id === watchedCategoryId) ?? null,
    [filteredCategories, watchedCategoryId],
  );

  const goNext = useCallback(() => {
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }, []);

  const goBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const validateStep = useCallback(
    (currentStep: number): boolean => {
      const values = getValues();
      if (currentStep === 0 && !values.category_id) {
        Alert.alert("Category required", "Please select a category to continue");
        return false;
      }
      if (currentStep === 1) {
        if (!values.title || values.title.length < 3) {
          Alert.alert("Title required", "Title must be at least 3 characters");
          return false;
        }
        if (!values.price || values.price <= 0) {
          Alert.alert("Price required", "Price must be a positive number");
          return false;
        }
      }
      return true;
    },
    [getValues],
  );

  const handleNext = useCallback(() => {
    if (validateStep(step)) {
      goNext();
    }
  }, [step, validateStep, goNext]);

  const onSaveDraft = useCallback(
    (data: WizardFormValues) => {
      createDraftMutation.mutate(
        {
          category_id: data.category_id,
          title: data.title,
          description: data.description ?? null,
          price: data.price,
          price_unit: data.price_unit ?? null,
          quantity_available: data.quantity_available ?? null,
          quantity_unit: data.quantity_unit ?? null,
          condition: data.condition,
          attributes: {},
          contact_preferences: data.contact_preferences,
        },
        {
          onSuccess: (listing) => {
            Alert.alert("Draft saved", "Your listing draft has been saved.", [
              {
                text: "Continue to publish",
                onPress: () => router.push({ pathname: "/create/publish", params: { id: listing.id } }),
              },
            ]);
          },
          onError: (err: Error) => {
            Alert.alert("Save failed", err.message);
          },
        },
      );
    },
    [createDraftMutation, router],
  );

  return (
    <View style={styles.container}>
      <WizardProgress currentStep={step} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {step === 0 ? (
          <CategoryStep
            categories={filteredCategories}
            selectedId={watchedCategoryId}
            onSelect={(id) => setValue("category_id", id)}
            error={errors.category_id?.message}
          />
        ) : null}

        {step === 1 ? (
          <DetailsStep
            control={control}
            errors={errors}
            counties={counties ?? []}
            localities={localities ?? []}
            selectedCounty={selectedCounty}
            onSelectCounty={setSelectedCounty}
          />
        ) : null}

        {step === 2 ? (
          <MediaStep
            listingId={null}
            uris={watchedMediaUris}
            onChange={(uris) => setValue("media_uris", uris)}
          />
        ) : null}

        {step === 3 ? (
          <ReviewStep
            values={getValues()}
            categoryName={selectedCategory?.name ?? "—"}
            countyName={counties?.find((c) => c.id === selectedCounty)?.name ?? null}
          />
        ) : null}
      </ScrollView>

      <View style={styles.navBar}>
        {step > 0 ? (
          <Button label="Back" onPress={goBack} variant="secondary" />
        ) : (
          <View />
        )}
        {step < TOTAL_STEPS - 1 ? (
          <Button label="Next" onPress={handleNext} fullWidth />
        ) : (
          <Button
            label="Save Draft"
            onPress={handleSubmit(onSaveDraft)}
            disabled={createDraftMutation.isPending}
            fullWidth
          />
        )}
      </View>
    </View>
  );
}

type CategoryStepProps = {
  categories: { id: string; name: string; description: string | null }[];
  selectedId: string;
  onSelect: (id: string) => void;
  error?: string;
};

function CategoryStep({ categories, selectedId, onSelect, error }: CategoryStepProps) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Select a Category</Text>
      <Text style={styles.stepSubtitle}>Choose the most specific category for your listing</Text>

      {categories.length === 0 ? (
        <Text style={styles.emptyText}>No categories available for this type.</Text>
      ) : null}

      <View style={styles.categoryList}>
        {categories.map((cat) => {
          const selected = cat.id === selectedId;
          return (
            <Pressable
              key={cat.id}
              style={[styles.categoryCard, selected && styles.categoryCardActive]}
              onPress={() => onSelect(cat.id)}
            >
              <View style={[styles.radio, selected && styles.radioActive]} />
              <View style={styles.categoryInfo}>
                <Text style={[styles.categoryLabel, selected && styles.categoryLabelActive]}>
                  {cat.name}
                </Text>
                {cat.description ? (
                  <Text style={styles.categoryDescription} numberOfLines={2}>
                    {cat.description}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

type DetailsStepProps = {
  control: ReturnType<typeof useForm<WizardFormValues>>["control"];
  errors: ReturnType<typeof useForm<WizardFormValues>>["formState"]["errors"];
  counties: { id: string; name: string }[];
  localities: { id: string; name: string }[];
  selectedCounty: string | null;
  onSelectCounty: (id: string) => void;
};

function DetailsStep({ control, errors, counties, localities, selectedCounty, onSelectCounty }: DetailsStepProps) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Listing Details</Text>
      <Text style={styles.stepSubtitle}>Provide the essential information about your listing</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Title *</Text>
        <Controller
          control={control}
          name="title"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              placeholder="e.g. Fresh tomatoes Grade A"
              placeholderTextColor={colors.textSecondary}
            />
          )}
        />
        {errors.title ? <Text style={styles.errorText}>{errors.title.message}</Text> : null}
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Description</Text>
        <Controller
          control={control}
          name="description"
          render={({ field: { value, onChange } }) => (
            <TextInput
              style={[styles.input, styles.textArea]}
              value={value ?? ""}
              onChangeText={onChange}
              placeholder="Describe your listing..."
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          )}
        />
        {errors.description ? <Text style={styles.errorText}>{errors.description.message}</Text> : null}
      </View>

      <View style={styles.row}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Price (KES) *</Text>
          <Controller
            control={control}
            name="price"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                value={value ? String(value) : ""}
                onChangeText={(v) => onChange(v ? parseFloat(v) : 0)}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
              />
            )}
          />
          {errors.price ? <Text style={styles.errorText}>{errors.price.message}</Text> : null}
        </View>

        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Per unit</Text>
          <Controller
            control={control}
            name="price_unit"
            render={({ field: { value, onChange } }) => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                <View style={styles.chipRow}>
                  {PRICE_UNITS.map((unit) => {
                    const selected = value === unit;
                    return (
                      <Pressable
                        key={unit}
                        style={[styles.chip, selected && styles.chipActive]}
                        onPress={() => onChange(unit)}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextActive]}>{unit}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Quantity available</Text>
          <Controller
            control={control}
            name="quantity_available"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                value={value != null ? String(value) : ""}
                onChangeText={(v) => onChange(v ? parseFloat(v) : null)}
                placeholder="0"
                placeholderTextColor={colors.textSecondary}
                keyboardType="numeric"
              />
            )}
          />
        </View>

        <View style={[styles.field, { flex: 1 }]}>
          <Text style={styles.label}>Quantity unit</Text>
          <Controller
            control={control}
            name="quantity_unit"
            render={({ field: { value, onChange } }) => (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                <View style={styles.chipRow}>
                  {QUANTITY_UNITS.map((unit) => {
                    const selected = value === unit;
                    return (
                      <Pressable
                        key={unit}
                        style={[styles.chip, selected && styles.chipActive]}
                        onPress={() => onChange(unit)}
                      >
                        <Text style={[styles.chipText, selected && styles.chipTextActive]}>{unit}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Condition</Text>
        <Controller
          control={control}
          name="condition"
          render={({ field: { value, onChange } }) => (
            <View style={styles.chipRow}>
              {CONDITION_OPTIONS.map((opt) => {
                const selected = value === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => onChange(opt.value)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>{opt.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>County</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          <View style={styles.chipRow}>
            {counties.map((c) => {
              const selected = selectedCounty === c.id;
              return (
                <Pressable
                  key={c.id}
                  style={[styles.chip, selected && styles.chipActive]}
                  onPress={() => onSelectCounty(c.id)}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {selectedCounty && localities.length > 0 ? (
        <View style={styles.field}>
          <Text style={styles.label}>Locality</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            <View style={styles.chipRow}>
              {localities.map((l) => (
                <Pressable key={l.id} style={styles.chip} onPress={() => undefined}>
                  <Text style={styles.chipText}>{l.name}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.field}>
        <Text style={styles.label}>Contact preferences</Text>
        <View style={styles.contactRow}>
          <Controller
            control={control}
            name="contact_preferences"
            render={({ field: { value, onChange } }) => (
              <>
                <Pressable
                  style={[styles.contactChip, value?.telephone && styles.chipActive]}
                  onPress={() => onChange({ ...value, telephone: !value?.telephone })}
                >
                  <Text style={[styles.chipText, value?.telephone && styles.chipTextActive]}>Telephone</Text>
                </Pressable>
                <Pressable
                  style={[styles.contactChip, value?.whatsapp && styles.chipActive]}
                  onPress={() => onChange({ ...value, whatsapp: !value?.whatsapp })}
                >
                  <Text style={[styles.chipText, value?.whatsapp && styles.chipTextActive]}>WhatsApp</Text>
                </Pressable>
              </>
            )}
          />
        </View>
      </View>
    </View>
  );
}

type ReviewStepProps = {
  values: WizardFormValues;
  categoryName: string;
  countyName: string | null;
};

function ReviewStep({ values, categoryName, countyName }: ReviewStepProps) {
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Review & Save</Text>
      <Text style={styles.stepSubtitle}>Check your listing before saving as a draft</Text>

      <View style={styles.reviewCard}>
        <ReviewRow label="Category" value={categoryName} />
        <ReviewRow label="Title" value={values.title} />
        <ReviewRow label="Description" value={values.description ?? "—"} />
        <ReviewRow label="Price" value={`KES ${values.price.toLocaleString()} / ${values.price_unit ?? "unit"}`} />
        {values.quantity_available != null ? (
          <ReviewRow
            label="Quantity"
            value={`${values.quantity_available} ${values.quantity_unit ?? ""}`.trim()}
          />
        ) : null}
        <ReviewRow label="Condition" value={values.condition} />
        {countyName ? <ReviewRow label="County" value={countyName} /> : null}
        <ReviewRow
          label="Contact"
          value={[
            values.contact_preferences?.telephone ? "Telephone" : null,
            values.contact_preferences?.whatsapp ? "WhatsApp" : null,
          ]
            .filter(Boolean)
            .join(", ") || "—"}
        />
        <ReviewRow label="Photos" value={`${values.media_uris.length} selected`} />
      </View>

      <Text style={styles.reviewNote}>
        Saving as a draft. You can publish and pay after review.
      </Text>
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue} numberOfLines={3}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[3] },
  navBar: {
    flexDirection: "row",
    gap: spacing[2],
    padding: spacing[3],
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: "center",
  },
  stepContainer: { gap: spacing[3] },
  stepTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  stepSubtitle: { fontSize: typography.bodySm, color: colors.textSecondary },
  emptyText: { fontSize: typography.body, color: colors.textSecondary, textAlign: "center", padding: spacing[4] },
  categoryList: { gap: spacing[2] },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    minHeight: layout.touchTargetMin,
  },
  categoryCardActive: { borderColor: colors.primary, backgroundColor: colors.secondaryLight },
  radio: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
  },
  radioActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  categoryInfo: { flex: 1, gap: 2 },
  categoryLabel: { fontSize: typography.body, fontWeight: "600", color: colors.text },
  categoryLabelActive: { color: colors.primary },
  categoryDescription: { fontSize: typography.metadata, color: colors.textSecondary },
  field: { gap: spacing[1] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: colors.text },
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
  textArea: { minHeight: 100, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: spacing[3] },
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
  contactRow: { flexDirection: "row", gap: spacing[2] },
  contactChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    minHeight: 36,
    justifyContent: "center",
  },
  errorText: { fontSize: typography.metadata, color: colors.error, marginTop: 2 },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    gap: spacing[2],
  },
  reviewRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing[3] },
  reviewLabel: { fontSize: typography.bodySm, fontWeight: "600", color: colors.textSecondary, flexShrink: 0 },
  reviewValue: { fontSize: typography.bodySm, color: colors.text, textAlign: "right", flex: 1 },
  reviewNote: {
    fontSize: typography.metadata,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: spacing[2],
  },
});