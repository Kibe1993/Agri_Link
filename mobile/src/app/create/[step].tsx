import { StyleSheet, View, Text, Pressable, ScrollView, TextInput, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useForm, useWatch, Controller, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { WizardProgress } from "@/components/create/wizard-progress";
import { MediaStep } from "@/components/create/media-step";
import { UnitPicker } from "@/components/create/unit-picker";
import { SelectPicker } from "@/components/create/select-picker";
import { useCategories } from "@/lib/query/hooks/use-categories";
import { useCreateDraft, useCreatePost } from "@/lib/query/hooks/use-listing";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateListing } from "@/services/listing.service";
import type { CreateDraftInput, UpdateListingInput } from "@/schemas/listing.schema";
import { useCounties, useLocalities } from "@/lib/query/hooks/use-counties";
import {
  wizardFormSchema,
  type WizardFormValues,
  CONDITION_OPTIONS,
} from "@/schemas/create-listing.schema";
import type { ListingType } from "@/types/category.types";
import { useCreateFormDraft } from "@/lib/hooks/use-create-form-draft";
import { CATEGORY_TYPE_FIELDS, CATEGORY_TYPE_PRICE_UNITS, QUOTE_ALLOWED_TYPES } from "@/lib/category-tailored-fields.config";
import { buildCanonicalPayload, LISTING_TYPE_ACTIVITY_MAP, type CanonicalFormState } from "@listing-shared/index";

const TOTAL_STEPS = 6;

const CATEGORY_TYPE_LABELS: Record<ListingType, {
  titlePlaceholder: string;
  descriptionPlaceholder: string;
  priceUnits: string[];
  quantityUnits: string[];
}> = {
  produce: {
    titlePlaceholder: "e.g. Fresh tomatoes Grade A",
    descriptionPlaceholder: "Describe your produce — variety, grade, harvest, availability...",
    priceUnits: ["kg", "bag", "crate", "litre", "piece", "dozen", "tonne", "bunch"],
    quantityUnits: ["kg", "bag", "crate", "litre", "piece", "dozen", "tonne", "bunch"],
  },
  products: {
    titlePlaceholder: "e.g. NPK Fertiliser 50kg bag",
    descriptionPlaceholder: "Describe the input or equipment — brand, model, specifications...",
    priceUnits: ["piece", "bag", "kg", "litre", "tonne"],
    quantityUnits: ["piece", "bag", "kg", "litre", "tonne"],
  },
  services: {
    titlePlaceholder: "e.g. Tractor ploughing per acre",
    descriptionPlaceholder: "Describe the service — scope, area, duration, qualifications...",
    priceUnits: ["per_hour", "per_day", "per_acre", "per_job", "fixed"],
    quantityUnits: ["hour", "day", "acre", "job", "session"],
  },
  finance: {
    titlePlaceholder: "e.g. Short-term operating loan",
    descriptionPlaceholder: "Describe the financial product — terms, eligibility, amounts...",
    priceUnits: ["fixed"],
    quantityUnits: [],
  },
};

export default function CreateWizardScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const params = useLocalSearchParams<{ step?: string; category?: string; activity?: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const initialStep = params.step ? parseInt(params.step, 10) : 0;
  const categoryType = (params.category ?? "produce") as ListingType;
  // V10 fix: Use the activity param from the create tab instead of deriving it
  // from categoryType via LISTING_TYPE_ACTIVITY_MAP (which only has 4 entries).
  // The create tab passes the correct activity (e.g. sell_livestock, advertise_equipment).
  const activityOverride = params.activity ?? null;

  const [step, setStep] = useState<number>(Math.min(Math.max(initialStep, 0), TOTAL_STEPS - 1));
  const [selectedCounty, setSelectedCounty] = useState<string | null>(null);

  const { data: categories } = useCategories();
  const { data: counties } = useCounties();
  const { data: localities } = useLocalities(selectedCounty);
  const createDraftMutation = useCreateDraft();
  const createPostMutation = useCreatePost();
  const queryClient = useQueryClient();
  const [draftId, setDraftId] = useState<string | null>(null);
  const [isPreparingDraft, setIsPreparingDraft] = useState(false);
  // Ref guard to prevent double draft creation from rapid double-taps on "Next"
  // or "Save Draft".  useState is async-batched so two taps in the same frame
  // can both see !draftId before setDraftId commits.  A ref is synchronous.
  const draftCreationInFlight = useRef(false);

  const updateDraftMutation = useMutation({
    mutationFn: async (vars: { id: string; input: UpdateListingInput }) => {
      const result = await updateListing(vars.id, vars.input);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to update draft");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
    },
  });

  const buildCanonicalInput = useCallback(
    (data: WizardFormValues): CreateDraftInput & { activity: string } => {
      const canonicalState: CanonicalFormState = {
        category_id: data.category_id || null,
        custom_category: data.custom_category ?? null,
        title: data.title,
        description: data.description ?? null,
        price: data.price_type === "quote" ? null : (data.price ?? null),
        price_type: data.price_type,
        price_unit: data.price_unit ?? null,
        quantity_available: data.quantity_available ?? null,
        quantity_unit: data.quantity_unit ?? null,
        condition: data.condition,
        location_id: data.location_id ?? null,
        locality: data.locality ?? null,
        attributes: data.attributes ?? {},
        type_specific: data.type_specific ?? {},
        contact_preferences: data.contact_preferences ?? { telephone: true, whatsapp: true },
        images: [],
      };
      // buildCanonicalPayload encodes all null-vs-empty, default, nesting,
      // and activity rules (D2/D4/D5/D6/D7/D8/D9/D10/D11/D14).
      const payload = buildCanonicalPayload(canonicalState, categoryType) as CreateDraftInput & { activity: string };
      // V10 fix: Override the activity with the one from the create tab.
      // buildCanonicalPayload derives from LISTING_TYPE_ACTIVITY_MAP which only
      // has 4 entries (produce→sell_produce, products→advertise_inputs, etc.).
      // This override ensures sell_livestock, advertise_equipment, etc. are preserved.
      if (activityOverride) {
        (payload as { activity: string }).activity = activityOverride;
      }
      return payload;
    },
    [categoryType],
  );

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
    // TODO(phase-4): remove this cast — T4.2 rewrites this wizard to use the
    // shared canonical schema with proper input/output generics. Temporary shim
    // for the Zod v4 + @hookform/resolvers v7 bump (Phase 0).
    resolver: zodResolver(wizardFormSchema) as unknown as Resolver<WizardFormValues>,
    defaultValues: {
      category_id: "",
      custom_category: null,
      title: "",
      description: "",
      price: 0,
      price_type: "fixed",
      price_unit: null,
      quantity_available: null,
      quantity_unit: null,
      condition: "not_applicable",
      location_id: null,
      locality: null,
      attributes: {},
      type_specific: {},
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

  // --- Draft persistence: restore on mount, save on changes, clear on submit ---
  const { saveDraft, loadDraft, clearDraft } = useCreateFormDraft();
  const draftRestored = useRef(false);

  // Restore draft on mount (once)
  useEffect(() => {
    if (draftRestored.current) return;
    draftRestored.current = true;

    (async () => {
      const draft = await loadDraft();
      if (!draft) return;

      // Only restore if the form is still empty (user hasn't started typing)
      const current = getValues();
      if (current.title || current.category_id) return;

      // Restore form values
      setValue("category_id", draft.values.category_id);
      setValue("title", draft.values.title);
      setValue("description", draft.values.description ?? "");
      setValue("price", draft.values.price);
      setValue("price_unit", draft.values.price_unit ?? null);
      setValue("quantity_available", draft.values.quantity_available ?? null);
      setValue("quantity_unit", draft.values.quantity_unit ?? null);
      setValue("condition", draft.values.condition);
      setValue("location_id", draft.values.location_id ?? null);
      setValue("locality", draft.values.locality ?? null);
      setValue("attributes", draft.values.attributes ?? {});
      setValue("type_specific", draft.values.type_specific ?? {});
      setValue("contact_preferences", draft.values.contact_preferences ?? { telephone: true, whatsapp: true });
      setValue("media_uris", draft.values.media_uris ?? []);

      setStep(draft.step);
      setSelectedCounty(draft.selectedCounty);
      setDraftId(draft.draftId ?? null);

      const ageMin = Math.round(
        (Date.now() - new Date(draft.savedAt).getTime()) / 60_000,
      );
      Alert.alert(
        "Draft restored",
        `Restored your in-progress listing from ${ageMin} min ago.`,
        [{ text: "Continue" }],
      );
    })();
  }, [loadDraft, getValues, setValue]);

  // Auto-save draft on form/step changes (debounced inside the hook)
  const allValues = watch();
  useEffect(() => {
    // Don't save until restoration has been attempted
    if (!draftRestored.current) return;
    // Don't save if the form is completely empty
    if (!allValues.title && !allValues.category_id) return;

    saveDraft({
      values: allValues,
      step,
      categoryType,
      selectedCounty,
      draftId,
    });
  }, [allValues, step, categoryType, selectedCounty, saveDraft]);


  const goNext = useCallback(() => {
    setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }, []);

  const goBack = useCallback(() => {
    setStep((s) => Math.max(s - 1, 0));
  }, []);

  const validateStep = useCallback(
    (currentStep: number): boolean => {
      const values = getValues();
      if (currentStep === 0 && !values.category_id && !values.custom_category) {
        Alert.alert("Category required", "Please select or type a category to continue");
        return false;
      }
      if (currentStep === 1) {
        if (!values.title || values.title.length < 3) {
          Alert.alert("Title required", "Title must be at least 3 characters");
          return false;
        }
      }
      if (currentStep === 2) {
        if (values.price_type === "fixed" && (!values.price || values.price <= 0)) {
          Alert.alert("Price required", "Price must be a positive number");
          return false;
        }
      }
      return true;
    },
    [getValues],
  );

  const handleNext = useCallback(async () => {
    if (!validateStep(step)) return;
    // When leaving the details step, ensure a draft exists so the media step
    // has a real listing ID to upload against. Without this, MediaStep receives
    // listingId=null and the upload branch is never taken — photos are only
    // stored as local file:// URIs and never reach Cloudinary/entity_media.
    if (step === 3 && !draftId && !draftCreationInFlight.current) {
      draftCreationInFlight.current = true;
      const values = getValues();
      setIsPreparingDraft(true);
      try {
        // T4.6: POST /api/listings via converged service.
        // buildCanonicalInput includes activity from LISTING_TYPE_ACTIVITY_MAP.
        const payload = buildCanonicalInput(values);
        const created = await createPostMutation.mutateAsync(payload);
        setDraftId(created.listing.id);
      } catch (err) {
        console.error("[create][handleNext] ERROR:", err);
        Alert.alert(
          "Could not start draft",
          err instanceof Error ? err.message : "Unknown error",
        );
        setIsPreparingDraft(false);
        draftCreationInFlight.current = false;
        return;
      }
      setIsPreparingDraft(false);
      draftCreationInFlight.current = false;
    }
    goNext();
  }, [step, validateStep, goNext, draftId, getValues, createPostMutation, buildCanonicalInput]);

  const onSaveDraft = useCallback(
    async (data: WizardFormValues) => {
      // Guard against double-tap on "Save Draft"
      if (draftCreationInFlight.current) return;
      const payload = buildCanonicalInput(data);
      // If the draft was already created when entering the media step, update
      // it with the final values; otherwise create it now (fallback for a
      // deep-link directly to the review step).
      if (draftId) {
        // Update path: strip activity (not editable post-create, not in updateListingSchema)
        const { activity: _activity, ...updateInput } = payload;
        try {
          await updateDraftMutation.mutate({ id: draftId, input: updateInput });
        } catch (err) {
          Alert.alert("Save failed", err instanceof Error ? err.message : "Unknown error");
          return;
        }
        Alert.alert("Draft saved", "Your listing draft has been saved.", [
          {
            text: "Continue to publish",
            onPress: () => {
              clearDraft();
              router.push({ pathname: "/create/publish", params: { id: draftId } });
            },
          },
        ]);
        return;
      }
      draftCreationInFlight.current = true;
      createPostMutation.mutate(
        payload,
        {
          onSuccess: (result) => {
            draftCreationInFlight.current = false;
            clearDraft();
            Alert.alert("Draft saved", "Your listing draft has been saved.", [
              {
                text: "Continue to publish",
                onPress: () => router.push({
                  pathname: "/create/publish",
                  params: {
                    id: result.listing.id,
                    creditCost: String(result.paymentOptions?.creditCost ?? 0),
                    creditsAvailable: String(result.paymentOptions?.creditsAvailable ?? 0),
                  },
                }),
              },
            ]);
          },
          onError: (err: Error) => {
            draftCreationInFlight.current = false;
            Alert.alert("Save failed", err.message);
          },
        });
    },
    [draftId, createPostMutation, updateDraftMutation, buildCanonicalInput, clearDraft, router],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <WizardProgress currentStep={step} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {step === 0 ? (
          <CategoryStep
            categories={filteredCategories}
            selectedId={watchedCategoryId ?? null}
            onSelect={(id) => {
              setValue("category_id", id);
              setValue("custom_category", null);
            }}
            customCategory={watch("custom_category") ?? null}
            onCustomCategoryChange={(v) => {
              setValue("custom_category", v || null);
              if (v) setValue("category_id", null);
            }}
            error={errors.category_id?.message ?? errors.custom_category?.message}
          />
        ) : null}

        {step === 1 ? (
          <DetailsStep
            control={control}
            errors={errors}
            categoryType={categoryType}
            setValue={setValue}
          />
        ) : null}

        {step === 2 ? (
          <PricingStep
            control={control}
            errors={errors}
            categoryType={categoryType}
            setValue={setValue}
          />
        ) : null}

        {step === 3 ? (
          <LocationStep
            control={control}
            errors={errors}
            counties={counties ?? []}
            localities={localities ?? []}
            selectedCounty={selectedCounty}
            onSelectCounty={(id) => {
              setSelectedCounty(id);
              setValue("location_id", id);
              setValue("locality", null);
            }}
            selectedLocality={watch("locality") ?? null}
            onSelectLocality={(id) => setValue("locality", id)}
          />
        ) : null}

        {step === 4 ? (
          <MediaStep
            listingId={draftId}
            uris={watchedMediaUris}
            onChange={(uris) => setValue("media_uris", uris, { shouldDirty: true })}
          />
        ) : null}

        {step === 5 ? (
          <ReviewStep
            values={getValues()}
            categoryName={selectedCategory?.name ?? "—"}
            countyName={counties?.find((c) => c.id === selectedCounty)?.name ?? null}
          />
        ) : null}
      </ScrollView>

      <View style={[styles.navBar, { paddingBottom: insets.bottom + spacing[4] }]}>
        {step > 0 ? (
          <Button label="Back" onPress={goBack} variant="outline" />
        ) : (
          <View />
        )}
        {step < TOTAL_STEPS - 1 ? (
          <Button label="Next" onPress={handleNext} disabled={isPreparingDraft} style={{ flex: 1 }} />
        ) : (
          <Button
            label="Save Draft"
            onPress={handleSubmit(onSaveDraft)}
            disabled={createPostMutation.isPending || updateDraftMutation.isPending}
            style={{ flex: 1 }}
          />
        )}
      </View>
    </View>
  );
}

type CategoryStepProps = {
  categories: { id: string; name: string; description: string | null }[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  customCategory: string | null;
  onCustomCategoryChange: (value: string) => void;
  error?: string;
};

function CategoryStep({ categories, selectedId, onSelect, customCategory, onCustomCategoryChange, error }: CategoryStepProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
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

      <View style={styles.field}>
        <Text style={styles.label}>Or type a custom category</Text>
        <TextInput
          style={styles.input}
          value={customCategory ?? ""}
          onChangeText={onCustomCategoryChange}
          placeholder="e.g. Beekeeping supplies"
          placeholderTextColor={colors.textSecondary}
        />
        {customCategory && customCategory.trim() ? (
          <Text style={styles.categoryHint}>A new category &quot;{customCategory}&quot; will be created.</Text>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

type StepComponentProps = {
  control: ReturnType<typeof useForm<WizardFormValues>>["control"];
  errors: ReturnType<typeof useForm<WizardFormValues>>["formState"]["errors"];
  categoryType: ListingType;
  setValue: ReturnType<typeof useForm<WizardFormValues>>["setValue"];
};

function DetailsStep({ control, errors, categoryType, setValue }: StepComponentProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const labels = CATEGORY_TYPE_LABELS[categoryType];
  const tailoredFields = CATEGORY_TYPE_FIELDS[categoryType] ?? [];
  const typeSpecificValues = useWatch({ control, name: "type_specific" }) ?? {};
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
                placeholder={labels.titlePlaceholder}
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
              placeholder={labels.descriptionPlaceholder}
              placeholderTextColor={colors.textSecondary}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          )}
        />
        {errors.description ? <Text style={styles.errorText}>{errors.description.message}</Text> : null}
      </View>

      <Controller
        control={control}
        name="condition"
        render={({ field: { value, onChange } }) => (
          <SelectPicker
            label="Condition"
            value={value}
            options={CONDITION_OPTIONS}
            onChange={onChange}
          />
        )}
      />

      {/* T4.3: Type-specific fields from shared config (D15 fix) */}
      {tailoredFields.length > 0 ? (
        <View style={styles.field}>
          <Text style={styles.label}>Type-specific details</Text>
          {tailoredFields.map((field) => {
            const fieldValue = typeSpecificValues[field.key] ?? "";
            return (
              <View key={field.key} style={styles.field}>
                <Text style={styles.label}>{field.label}</Text>
                {field.inputType === "select" && field.options ? (
                  <SelectPicker
                    label={field.label}
                    value={fieldValue}
                    options={field.options.map((opt) => ({ value: opt, label: opt }))}
                    onChange={(v) => setValue("type_specific", { ...typeSpecificValues, [field.key]: v })}
                  />
                ) : (
                  <TextInput
                    style={styles.input}
                    value={fieldValue}
                    onChangeText={(v) => setValue("type_specific", { ...typeSpecificValues, [field.key]: v })}
                    placeholder={field.inputType === "date" ? "YYYY-MM-DD" : ""}
                    placeholderTextColor={colors.textSecondary}
                  />
                )}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function PricingStep({ control, errors, categoryType, setValue }: StepComponentProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const labels = CATEGORY_TYPE_LABELS[categoryType];
  const allowsQuote = QUOTE_ALLOWED_TYPES.includes(categoryType);
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Pricing & Quantity</Text>
      <Text style={styles.stepSubtitle}>Set your price and available quantity</Text>

      <Controller
        control={control}
        name="price_type"
        render={({ field: { value, onChange } }) => (
          <View style={styles.field}>
            <Text style={styles.label}>Pricing</Text>
            <View style={styles.priceTypeRow}>
              <Pressable
                style={[styles.priceTypeChip, value === "fixed" && styles.priceTypeChipActive]}
                onPress={() => {
                  onChange("fixed");
                  setValue("price", 0);
                }}
              >
                <Text style={[styles.priceTypeText, value === "fixed" && styles.priceTypeTextActive]}>Fixed Price</Text>
              </Pressable>
              {allowsQuote ? (
                <Pressable
                  style={[styles.priceTypeChip, value === "quote" && styles.priceTypeChipActive]}
                  onPress={() => {
                    onChange("quote");
                    setValue("price", null);
                  }}
                >
                  <Text style={[styles.priceTypeText, value === "quote" && styles.priceTypeTextActive]}>Request Quote</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        )}
      />

      <Controller
        control={control}
        name="price_type"
        render={({ field: { value: priceType } }) =>
          priceType === "quote" ? (
            <View style={styles.field}>
              <Text style={styles.categoryHint}>Buyers will contact you for a price.</Text>
            </View>
          ) : (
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

              <View style={{ flex: 1 }}>
                <Controller
                  control={control}
                  name="price_unit"
                  render={({ field: { value, onChange } }) => (
                    <UnitPicker
                      label="Per unit"
                      value={value ?? ""}
                      presets={CATEGORY_TYPE_PRICE_UNITS[categoryType] ?? labels.priceUnits}
                      onChange={onChange}
                    />
                  )}
                />
              </View>
            </View>
          )
        }
      />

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

        <View style={{ flex: 1 }}>
          <Controller
            control={control}
            name="quantity_unit"
            render={({ field: { value, onChange } }) => (
              <UnitPicker
                label="Quantity unit"
                value={value ?? ""}
                presets={labels.quantityUnits}
                onChange={onChange}
              />
            )}
          />
        </View>
      </View>
    </View>
  );
}

type LocationStepProps = {
  control: ReturnType<typeof useForm<WizardFormValues>>["control"];
  errors: ReturnType<typeof useForm<WizardFormValues>>["formState"]["errors"];
  counties: { id: string; name: string }[];
  localities: { id: string; name: string }[];
  selectedCounty: string | null;
  onSelectCounty: (id: string) => void;
  selectedLocality: string | null;
  onSelectLocality: (id: string) => void;
};

function LocationStep({ control, counties, localities, selectedCounty, onSelectCounty, selectedLocality, onSelectLocality }: LocationStepProps) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Location & Contact</Text>
      <Text style={styles.stepSubtitle}>Where is this listing, and how can buyers reach you?</Text>

      <SelectPicker
        label="County"
        value={selectedCounty}
        options={counties.map((c) => ({ value: c.id, label: c.name }))}
        onChange={onSelectCounty}
        searchable
      />

      {/* T4.4: Locality writes to `locality`, not `location_id` (D7/D14 fix) */}
      {selectedCounty && localities.length > 0 ? (
        <SelectPicker
          label="Locality"
          value={selectedLocality}
          options={localities.map((l) => ({ value: l.id, label: l.name }))}
          onChange={onSelectLocality}
          searchable
        />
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
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const priceDisplay = values.price_type === "quote"
    ? "Request Quote"
    : `KES ${(values.price ?? 0).toLocaleString()} / ${values.price_unit ?? "unit"}`;
  return (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Review & Save</Text>
      <Text style={styles.stepSubtitle}>Check your listing before saving as a draft</Text>

      <View style={styles.reviewCard}>
        <ReviewRow label="Category" value={values.custom_category ?? categoryName} />
        <ReviewRow label="Title" value={values.title} />
        <ReviewRow label="Description" value={values.description ?? "—"} />
        <ReviewRow label="Price" value={priceDisplay} />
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
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue} numberOfLines={3}>
        {value}
      </Text>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[5] },
  navBar: {
    flexDirection: "row",
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: c.surface,
    borderTopWidth: 1,
    borderTopColor: c.border,
    alignItems: "center",
  },
  stepContainer: { gap: spacing[5] },
  stepTitle: { fontSize: typography.sectionHeading, fontWeight: "700", color: c.text },
  stepSubtitle: { fontSize: typography.bodySm, color: c.textSecondary, lineHeight: typography.bodySm * typography.lineHeightNormal },
  emptyText: { fontSize: typography.body, color: c.textSecondary, textAlign: "center", padding: spacing[4] },
  categoryList: { gap: spacing[2] },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
  },
  categoryCardActive: { borderColor: c.primary, backgroundColor: c.secondaryLight },
  radio: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: c.border,
  },
  radioActive: { borderColor: c.primary, backgroundColor: c.primary },
  categoryInfo: { flex: 1, gap: 2 },
  categoryLabel: { fontSize: typography.body, fontWeight: "600", color: c.text },
  categoryLabelActive: { color: c.primary },
  categoryDescription: { fontSize: typography.metadata, color: c.textSecondary, lineHeight: typography.metadata * typography.lineHeightNormal },
  field: { gap: spacing[2] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: c.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
  },
  textArea: { minHeight: 120, textAlignVertical: "top" },
  row: { flexDirection: "row", gap: spacing[4] },
  chipScroll: { flexGrow: 0 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  chip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    minHeight: 40,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontSize: typography.bodySm, color: c.text, fontWeight: "500" },
  chipTextActive: { color: c.surface, fontWeight: "600" },
  contactRow: { flexDirection: "row", gap: spacing[2] },
  contactChip: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    minHeight: 44,
    justifyContent: "center",
  },
  priceTypeRow: { flexDirection: "row", gap: spacing[2] },
  priceTypeChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    minHeight: 44,
    justifyContent: "center",
  },
  priceTypeChipActive: { borderColor: c.primary, backgroundColor: c.secondaryLight },
  priceTypeText: { fontSize: typography.bodySm, color: c.text, fontWeight: "500" },
  priceTypeTextActive: { color: c.primary, fontWeight: "600" },
  categoryHint: { fontSize: typography.metadata, color: c.textSecondary, fontStyle: "italic" },
  errorText: { fontSize: typography.metadata, color: c.error, marginTop: 2 },
  reviewCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: spacing[5],
    gap: spacing[3],
  },
  reviewRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing[3] },
  reviewLabel: { fontSize: typography.bodySm, fontWeight: "600", color: c.textSecondary, flexShrink: 0 },
  reviewValue: { fontSize: typography.bodySm, color: c.text, textAlign: "right", flex: 1 },
  reviewNote: {
    fontSize: typography.metadata,
    color: c.textSecondary,
    textAlign: "center",
    marginTop: spacing[3],
  },
});