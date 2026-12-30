import { useState, useCallback, useMemo } from "react";
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { ChevronDown, Check, X, Search } from "lucide-react-native";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

type Option = {
  value: string;
  label: string;
};

type Props = {
  label: string;
  value: string | null;
  options: Option[];
  onChange: (value: string) => void;
  searchable?: boolean;
  placeholder?: string;
  disabled?: boolean;
};

export function SelectPicker({
  label,
  value,
  options,
  onChange,
  searchable = false,
  placeholder = "Select...",
  disabled = false,
}: Props) {
  const colors = useColors();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const handleOpen = useCallback(() => {
    setQuery("");
    setOpen(true);
  }, []);

  const handleSelect = useCallback(
    (selectedValue: string) => {
      onChange(selectedValue);
      setOpen(false);
    },
    [onChange],
  );

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value],
  );

  const displayValue = selectedOption?.label ?? placeholder;

  const filteredOptions = useMemo(() => {
    if (!searchable || !query.trim()) return options;
    const lower = query.trim().toLowerCase();
    return options.filter((o) => o.label.toLowerCase().includes(lower));
  }, [options, query, searchable]);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={[styles.field, disabled && styles.fieldDisabled]} onPress={handleOpen} disabled={disabled}>
        <Text
          style={[styles.fieldText, !selectedOption && styles.placeholder]}
          numberOfLines={1}
        >
          {displayValue}
        </Text>
        <ChevronDown size={18} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={styles.sheetWrapper}
          >
            <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>{label}</Text>
                <Pressable style={styles.closeButton} onPress={() => setOpen(false)}>
                  <X size={20} color={colors.textSecondary} />
                </Pressable>
              </View>

              {searchable ? (
                <View style={styles.searchRow}>
                  <Search size={18} color={colors.textSecondary} />
                  <TextInput
                    style={styles.searchInput}
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search..."
                    placeholderTextColor={colors.textSecondary}
                    autoFocus
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
              ) : null}

              <FlatList
                data={filteredOptions}
                keyExtractor={(item) => item.value}
                renderItem={({ item }) => {
                  const selected = item.value === value;
                  return (
                    <Pressable
                      style={[styles.optionRow, selected && styles.optionRowActive]}
                      onPress={() => handleSelect(item.value)}
                    >
                      <Text
                        style={[styles.optionText, selected && styles.optionTextActive]}
                      >
                        {item.label}
                      </Text>
                      {selected ? <Check size={18} color={colors.primary} /> : null}
                    </Pressable>
                  );
                }}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                style={styles.optionList}
                keyboardShouldPersistTaps="handled"
              />
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[2] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: c.textSecondary },
  field: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    minHeight: layout.touchTargetMin,
    backgroundColor: c.surface,
  },
  fieldDisabled: {
    opacity: 0.5,
  },
  fieldText: {
    fontSize: typography.body,
    color: c.text,
    flex: 1,
  },
  placeholder: { color: c.textSecondary },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "flex-end",
  },
  sheetWrapper: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    backgroundColor: c.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing[4],
    height: "60%",
    gap: spacing[3],
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sheetTitle: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: c.neutralBg,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    backgroundColor: c.ivory,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.body,
    color: c.text,
    paddingVertical: spacing[2],
  },
  optionList: { flex: 1 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    borderRadius: radius.md,
  },
  optionRowActive: { backgroundColor: c.secondaryLight },
  optionText: { fontSize: typography.body, color: c.text },
  optionTextActive: { color: c.primary, fontWeight: "600" },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
});