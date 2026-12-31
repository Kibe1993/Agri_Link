import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useState, useMemo, useCallback } from "react";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { useCategories, useCategoryBySlug } from "@/lib/query/hooks/use-categories";
import { useCounties, useLocalities } from "@/lib/query/hooks/use-counties";
import {
  applyFilters,
  clearFilters,
  useSearchFilters,
  type SearchFilters,
} from "@/lib/search/filter-store";
import { RADIUS_OPTIONS } from "@/types/geo.types";
import { requestLocationPermission } from "@/lib/device/geo-service";
import type { SortOption } from "@/types/search.types";
import type { CategoryAttribute } from "@/types/category.types";
import { Alert } from "react-native";

const SELLER_TYPES: { value: NonNullable<SearchFilters["sellerType"]>; label: string }[] = [
  { value: "individual", label: "Individual" },
  { value: "business", label: "Business" },
  { value: "service_provider", label: "Service Provider" },
];

const CONDITIONS: { value: NonNullable<SearchFilters["condition"]>; label: string }[] = [
  { value: "new", label: "New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
  { value: "not_applicable", label: "N/A" },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "recent", label: "Recent" },
  { value: "price_low", label: "Price: Low → High" },
  { value: "price_high", label: "Price: High → Low" },
  { value: "relevant", label: "Most Relevant" },
  { value: "featured", label: "Featured" },
];

export default function SearchFiltersScreen() {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const existing = useSearchFilters();
  const { data: categories } = useCategories();
  const { data: counties } = useCounties();

  const [draft, setDraft] = useState<SearchFilters>(existing);

  const selectedCategory = useMemo(
    () => (draft.categoryId ? categories?.find((c) => c.id === draft.categoryId) ?? null : null),
    [draft.categoryId, categories],
  );

  const { data: categoryWithAttrs } = useCategoryBySlug(selectedCategory?.slug ?? null);
  const filterableAttrs = useMemo<CategoryAttribute[]>(
    () => (categoryWithAttrs?.attributes ?? []).filter((a) => a.is_filterable),
    [categoryWithAttrs],
  );

  const { data: localities } = useLocalities(draft.countyId ?? null);

  const update = useCallback(<K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "categoryId") {
        next.subcategoryId = undefined;
        next.attributes = undefined;
      }
      if (key === "countyId") {
        next.locality = undefined;
      }
      return next;
    });
  }, []);

  const updateAttribute = useCallback((key: string, value: string | undefined) => {
    setDraft((prev) => {
      const attrs = { ...(prev.attributes ?? {}) };
      if (value === undefined || value === "") {
        delete attrs[key];
      } else {
        attrs[key] = value;
      }
      return { ...prev, attributes: attrs };
    });
  }, []);

  const handleRadiusSelect = useCallback(
    async (v: string) => {
      if (v === "nationwide" || v === "") {
        setDraft((prev) => ({ ...prev, radius_km: undefined, lat: undefined, lng: undefined }));
        return;
      }
      const radiusKm = Number(v);
      const result = await requestLocationPermission();
      if (!result.granted || !result.coords) {
        Alert.alert(
          "Location required",
          result.error ?? "Please grant location permission to use radius filtering.",
        );
        return;
      }
      setDraft((prev) => ({
        ...prev,
        radius_km: radiusKm,
        lat: result.coords!.lat,
        lng: result.coords!.lng,
      }));
    },
    [],
  );

  const handleApply = useCallback(() => {
    applyFilters(draft);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push("/(tabs)/search");
    }
  }, [draft, router]);

  const handleClear = useCallback(() => {
    clearFilters();
    setDraft({});
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Filters</Text>
        <Pressable onPress={handleClear} hitSlop={12}>
          <Text style={styles.clearAll}>Clear all</Text>
        </Pressable>
      </View>

      <Section title="Keyword">
        <TextInput
          style={styles.textInput}
          placeholder="Search term"
          placeholderTextColor={colors.textSecondary}
          value={draft.q ?? ""}
          onChangeText={(v) => update("q", v || undefined)}
          returnKeyType="done"
        />
      </Section>

      <Section title="Category">
        <ChipRow
          options={(categories ?? []).filter((c) => c.parent_id === null).map((c) => ({ value: c.id, label: c.name }))}
          selected={draft.categoryId}
          onSelect={(v) => update("categoryId", v)}
        />
      </Section>

      {selectedCategory ? (
        <Section title={`${selectedCategory.name} subcategory`}>
          <ChipRow
            options={(categories ?? [])
              .filter((c) => c.parent_id === selectedCategory.id)
              .map((c) => ({ value: c.id, label: c.name }))}
            selected={draft.subcategoryId}
            onSelect={(v) => update("subcategoryId", v || undefined)}
            compact
          />
        </Section>
      ) : null}

      {selectedCategory && filterableAttrs.length > 0 ? (
        <Section title={`${selectedCategory.name} attributes`}>
          {filterableAttrs.map((attr) => (
            <View key={attr.id} style={styles.attrRow}>
              <Text style={styles.attrLabel}>{attr.attribute_name}</Text>
              {attr.data_type === "select" && attr.options ? (
                <ChipRow
                  options={attr.options.map((o) => ({ value: o, label: o }))}
                  selected={
                    draft.attributes && typeof draft.attributes[attr.attribute_key] === "string"
                      ? (draft.attributes[attr.attribute_key] as string)
                      : undefined
                  }
                  onSelect={(v) => updateAttribute(attr.attribute_key, v)}
                  compact
                />
              ) : (
                <TextInput
                  style={styles.textInput}
                  placeholder={attr.data_type}
                  placeholderTextColor={colors.textSecondary}
                  value={
                    draft.attributes && typeof draft.attributes[attr.attribute_key] === "string"
                      ? (draft.attributes[attr.attribute_key] as string)
                      : ""
                  }
                  onChangeText={(v) => updateAttribute(attr.attribute_key, v || undefined)}
                />
              )}
            </View>
          ))}
        </Section>
      ) : null}

      <Section title="County">
        <ChipRow
          options={(counties ?? []).map((c) => ({ value: c.id, label: c.name }))}
          selected={draft.countyId}
          onSelect={(v) => update("countyId", v)}
        />
      </Section>

      {draft.countyId && localities && localities.length > 0 ? (
        <Section title="Locality">
          <ChipRow
            options={localities.map((l) => ({ value: l.name, label: l.name }))}
            selected={draft.locality}
            onSelect={(v) => update("locality", v)}
            compact
          />
        </Section>
      ) : null}

      <Section title="Price range (KES)">
        <View style={styles.priceRow}>
          <TextInput
            style={[styles.textInput, styles.priceInput]}
            placeholder="Min"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
            value={draft.minPrice !== undefined ? String(draft.minPrice) : ""}
            onChangeText={(v) => update("minPrice", v ? Number(v) : undefined)}
          />
          <Text style={styles.priceDash}>–</Text>
          <TextInput
            style={[styles.textInput, styles.priceInput]}
            placeholder="Max"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
            value={draft.maxPrice !== undefined ? String(draft.maxPrice) : ""}
            onChangeText={(v) => update("maxPrice", v ? Number(v) : undefined)}
          />
        </View>
      </Section>

      <Section title="Seller type">
        <ChipRow
          options={SELLER_TYPES}
          selected={draft.sellerType}
          onSelect={(v) => update("sellerType", (v || undefined) as SearchFilters["sellerType"])}
        />
      </Section>

      <Section title="Condition">
        <ChipRow
          options={CONDITIONS}
          selected={draft.condition}
          onSelect={(v) => update("condition", (v || undefined) as SearchFilters["condition"])}
        />
      </Section>

      <Section title="Radius">
        <ChipRow
          options={RADIUS_OPTIONS.map((r) => ({ value: r.value ?? "nationwide", label: r.label }))}
          selected={draft.radius_km ?? "nationwide"}
          onSelect={handleRadiusSelect}
        />
      </Section>

      <Section title="Posted within">
        <ChipRow
          options={[
            { value: "7", label: "7 days" },
            { value: "30", label: "30 days" },
            { value: "90", label: "90 days" },
          ]}
          selected={draft.postedWithinDays !== undefined ? String(draft.postedWithinDays) : undefined}
          onSelect={(v) => update("postedWithinDays", v ? Number(v) : undefined)}
        />
      </Section>

      <Section title="Month">
        <TextInput
          style={styles.textInput}
          placeholder="YYYY-MM (e.g. 2026-12)"
          placeholderTextColor={colors.textSecondary}
          value={draft.month ?? ""}
          onChangeText={(v) => update("month", /^\d{0,4}-?\d{0,2}$/.test(v) ? (v || undefined) : draft.month)}
          keyboardType="numbers-and-punctuation"
        />
      </Section>

      <Section title="Sort">
        <ChipRow
          options={SORT_OPTIONS}
          selected={draft.sort}
          onSelect={(v) => update("sort", (v || undefined) as SearchFilters["sort"])}
        />
      </Section>

      <View style={styles.actions}>
        <Button variant="outline" label="Clear" onPress={handleClear} fullWidth />
        <Button label="Apply filters" onPress={handleApply} fullWidth />
      </View>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function ChipRow({
  options,
  selected,
  onSelect,
  compact,
}: {
  options: { value: string | number; label: string }[];
  selected: string | number | undefined;
  onSelect: (value: string) => void;
  compact?: boolean;
}) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={[styles.chipRow, compact && styles.chipRowCompact]}>
      {options.map((opt) => {
        const isSelected = selected === opt.value;
        return (
          <Pressable
            key={String(opt.value)}
            style={[styles.chip, isSelected && styles.chipActive, compact && styles.chipCompact]}
            onPress={() => onSelect(isSelected ? "" : String(opt.value))}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing[4],
  },
  title: { fontSize: typography.pageHeading, fontWeight: "700", color: c.primary },
  clearAll: { fontSize: typography.bodySm, color: c.copper, fontWeight: "600" },
  section: { marginBottom: spacing[5] },
  sectionTitle: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.textSecondary,
    marginBottom: spacing[2],
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  textInput: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: Platform.select({ ios: spacing[3], android: spacing[2] }),
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.surface,
  },
  priceRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  priceInput: { flex: 1 },
  priceDash: { color: c.textSecondary, fontSize: typography.body },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing[2] },
  chipRowCompact: { gap: spacing[1] },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    minHeight: layout.touchTargetMin,
    justifyContent: "center",
  },
  chipCompact: { paddingHorizontal: spacing[2], paddingVertical: spacing[1], minHeight: 32 },
  chipActive: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontSize: typography.bodySm, color: c.text, fontWeight: "500" },
  chipTextActive: { color: c.surface, fontWeight: "600" },
  attrRow: { marginBottom: spacing[3] },
  attrLabel: { fontSize: typography.bodySm, color: c.text, marginBottom: spacing[1], fontWeight: "500" },
  actions: { gap: spacing[2], marginTop: spacing[4] },
});