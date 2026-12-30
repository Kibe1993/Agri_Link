import { useState, useCallback, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { ArrowLeft } from "lucide-react-native";
import { useListing, useUpdateListing } from "@/lib/query/hooks/use-listing";
import { SelectPicker } from "@/components/create/select-picker";
import { MediaManager } from "@/components/composite/media-manager";
import { Button } from "@/components/primitives/button";
import { LoadingState, ErrorState } from "@/components/primitives/states";
import type { UpdateListingInput } from "@/schemas/listing.schema";

type FormValues = {
  title: string;
  description: string;
  price: string;
  price_unit: string;
  quantity_available: string;
  quantity_unit: string;
  condition: string;
};

const CONDITION_OPTIONS = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "N/A" },
];

export default function EditListingScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const listingId = id ?? "";

  const { data: listing, isLoading, isError, error, refetch } = useListing(listingId);
  const updateMutation = useUpdateListing(listingId);

  const { control, handleSubmit, reset, formState } = useForm<FormValues>({
    defaultValues: {
      title: "",
      description: "",
      price: "",
      price_unit: "",
      quantity_available: "",
      quantity_unit: "",
      condition: "not_applicable",
    },
  });

  useEffect(() => {
    if (listing) {
      reset({
        title: listing.title,
        description: listing.description ?? "",
        price: String(listing.price),
        price_unit: listing.price_unit ?? "",
        quantity_available:
          listing.quantity_available !== null && listing.quantity_available !== undefined
            ? String(listing.quantity_available)
            : "",
        quantity_unit: listing.quantity_unit ?? "",
        condition: listing.condition ?? "not_applicable",
      });
    }
  }, [listing, reset]);

  const handleSave = useCallback(
    (values: FormValues) => {
      const input: UpdateListingInput = {
        title: values.title,
        description: values.description || null,
        price: Number(values.price),
        price_unit: values.price_unit || null,
        quantity_available: values.quantity_available ? Number(values.quantity_available) : null,
        quantity_unit: values.quantity_unit || null,
        condition: values.condition as UpdateListingInput["condition"],
      };

      updateMutation.mutate(input, {
        onSuccess: () => {
          Alert.alert("Saved", "Listing updated successfully.", [
            { text: "OK", onPress: () => router.back() },
          ]);
        },
        onError: (err: Error) => {
          Alert.alert("Error", err.message);
        },
      });
    },
    [updateMutation, router],
  );

  if (isLoading) {
    return (
      <View style={styles.container}>
        <LoadingState label="Loading listing..." />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load" message={error?.message} onRetry={() => refetch()} />
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.container}>
        <ErrorState title="Listing not found" message="This listing may have been removed." />
      </View>
    );
  }

  // L-15 fix: Field-level gating matching web's getAllowedEditFields logic.
  // Full edit (draft, corrections_requested): all fields editable.
  // Limited edit (active, paused): only description, price, quantity_available, quantity_unit.
  // No edit (sold, expired, suspended, etc.): all fields read-only.
  const FULL_EDIT_STATUSES = new Set(["draft", "corrections_requested"]);
  const LIMITED_EDIT_STATUSES = new Set(["active", "paused"]);
  const LIMITED_EDIT_FIELDS = new Set([
    "description",
    "price",
    "quantity_available",
    "quantity_unit",
  ]);

  const listingStatus = listing.status ?? "";
  const isFullEdit = FULL_EDIT_STATUSES.has(listingStatus);
  const isLimitedEdit = LIMITED_EDIT_STATUSES.has(listingStatus);
  const canEditAny = isFullEdit || isLimitedEdit;

  const isFieldEditable = (fieldName: string): boolean => {
    if (isFullEdit) return true;
    if (isLimitedEdit) return LIMITED_EDIT_FIELDS.has(fieldName);
    return false;
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.select({ ios: "padding", android: undefined })}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <ArrowLeft size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit Listing</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
        {!canEditAny ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              This listing is {listing.status?.replace(/_/g, " ")}. Editing is disabled for
              listings in this status.
            </Text>
          </View>
        ) : !isFullEdit ? (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              This listing is {listing.status?.replace(/_/g, " ")}. Only price, description,
              and quantity fields can be edited. Changes may trigger re-review.
            </Text>
          </View>
        ) : null}

        <MediaManager
          listingId={listing.id}
          onMediaChanged={() => refetch()}
          editable={isFullEdit}
        />

        <View style={styles.field}>
          <Text style={styles.label}>Title *</Text>
          <Controller
            control={control}
            name="title"
            rules={{ required: "Title is required", minLength: { value: 3, message: "Min 3 characters" } }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={[styles.input, !isFieldEditable("title") && styles.inputDisabled]}
                  value={value}
                  onChangeText={onChange}
                  placeholder="Listing title"
                  placeholderTextColor={colors.textSecondary}
                  editable={isFieldEditable("title")}
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <Controller
            control={control}
            name="description"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={[styles.input, styles.textArea, !isFieldEditable("description") && styles.inputDisabled]}
                value={value}
                onChangeText={onChange}
                placeholder="Describe your listing..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
                editable={isFieldEditable("description")}
              />
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Price (KES) *</Text>
          <Controller
            control={control}
            name="price"
            rules={{
              required: "Price is required",
              validate: (v) => Number(v) > 0 || "Price must be positive",
            }}
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={[styles.input, !isFieldEditable("price") && styles.inputDisabled]}
                  value={value}
                  onChangeText={onChange}
                  placeholder="0.00"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="numeric"
                  editable={isFieldEditable("price")}
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Price unit</Text>
          <Controller
            control={control}
            name="price_unit"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={[styles.input, !isFieldEditable("price_unit") && styles.inputDisabled]}
                value={value}
                onChangeText={onChange}
                placeholder="e.g. per kg, per bag"
                placeholderTextColor={colors.textSecondary}
                editable={isFieldEditable("price_unit")}
              />
            )}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.flex1]}>
            <Text style={styles.label}>Quantity available</Text>
            <Controller
              control={control}
              name="quantity_available"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  style={[styles.input, !isFieldEditable("quantity_available") && styles.inputDisabled]}
                  value={value}
                  onChangeText={onChange}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="numeric"
                  editable={isFieldEditable("quantity_available")}
                />
              )}
            />
          </View>
          <View style={[styles.field, styles.flex1]}>
            <Text style={styles.label}>Quantity unit</Text>
            <Controller
              control={control}
              name="quantity_unit"
              render={({ field: { value, onChange } }) => (
                <TextInput
                  style={[styles.input, !isFieldEditable("quantity_unit") && styles.inputDisabled]}
                  value={value}
                  onChangeText={onChange}
                  placeholder="e.g. kg, bags"
                  placeholderTextColor={colors.textSecondary}
                  editable={isFieldEditable("quantity_unit")}
                />
              )}
            />
          </View>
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
              disabled={!isFieldEditable("condition")}
            />
          )}
        />

        <Button
          label={updateMutation.isPending ? "Saving..." : "Save changes"}
          onPress={handleSubmit(handleSave)}
          disabled={updateMutation.isPending || formState.isSubmitting || !canEditAny}
          fullWidth
          style={{ marginTop: spacing[4] }}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[4],
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  headerTitle: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.text,
  },
  scroll: { flex: 1 },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[4] },
  notice: {
    backgroundColor: c.warningBg,
    borderRadius: radius.md,
    padding: spacing[3],
  },
  noticeText: {
    fontSize: typography.bodySm,
    color: c.warningText,
    lineHeight: typography.bodySm * typography.lineHeightRelaxed,
  },
  field: { gap: spacing[2] },
  row: { flexDirection: "row", gap: spacing[3] },
  flex1: { flex: 1 },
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
    minHeight: 48,
  },
  textArea: { minHeight: 120, textAlignVertical: "top" },
  inputDisabled: { opacity: 0.5, backgroundColor: c.neutralBg },
  errorText: { fontSize: typography.metadata, color: c.error, marginTop: 2 },
});