import { useState, useCallback } from "react";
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
import { ChevronDown, Check, X } from "lucide-react-native";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

type Props = {
  label: string;
  value: string;
  presets: string[];
  onChange: (value: string) => void;
};

export function UnitPicker({ label, value, presets, onChange }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  const handleOpen = useCallback(() => {
    setDraft(value);
    setOpen(true);
  }, [value]);

  const handleConfirm = useCallback(() => {
    const trimmed = draft.trim();
    if (trimmed) {
      onChange(trimmed);
    }
    setOpen(false);
  }, [draft, onChange]);

  const handleSelectPreset = useCallback(
    (preset: string) => {
      setDraft(preset);
    },
    [],
  );

  const displayValue = value || "Select...";

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.field} onPress={handleOpen}>
        <Text
          style={[styles.fieldText, !value && styles.placeholder]}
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
                <Text style={styles.sheetTitle}>Select unit</Text>
                <Pressable style={styles.closeButton} onPress={() => setOpen(false)}>
                  <X size={20} color={colors.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.inputRow}>
                <TextInput
                  style={styles.customInput}
                  value={draft}
                  onChangeText={setDraft}
                  placeholder="Type custom unit..."
                  placeholderTextColor={colors.textSecondary}
                  autoFocus
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Pressable
                  style={[styles.doneButton, !draft.trim() && styles.doneButtonDisabled]}
                  onPress={handleConfirm}
                  disabled={!draft.trim()}
                >
                  <Text style={styles.doneText}>Done</Text>
                </Pressable>
              </View>

              <Text style={styles.presetLabel}>Common units</Text>
              <FlatList
                data={presets}
                keyExtractor={(item) => item}
                renderItem={({ item }) => {
                  const selected = item === draft.trim();
                  return (
                    <Pressable
                      style={[styles.presetRow, selected && styles.presetRowActive]}
                      onPress={() => handleSelectPreset(item)}
                    >
                      <Text
                        style={[styles.presetText, selected && styles.presetTextActive]}
                      >
                        {item}
                      </Text>
                      {selected ? (
                        <Check size={18} color={colors.primary} />
                      ) : null}
                    </Pressable>
                  );
                }}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                style={styles.presetList}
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
  label: { fontSize: typography.bodySm, fontWeight: "600", color: c.text },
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
  inputRow: { flexDirection: "row", gap: spacing[2] },
  customInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.ivory,
    minHeight: layout.touchTargetMin,
  },
  doneButton: {
    backgroundColor: c.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    alignItems: "center",
    justifyContent: "center",
    minHeight: layout.touchTargetMin,
  },
  doneButtonDisabled: { opacity: 0.4 },
  doneText: { fontSize: typography.bodySm, fontWeight: "600", color: c.surface },
  presetLabel: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  presetList: { flex: 1 },
  presetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
  },
  presetRowActive: { backgroundColor: c.secondaryLight, borderRadius: radius.md },
  presetText: { fontSize: typography.body, color: c.text, textTransform: "capitalize" },
  presetTextActive: { color: c.primary, fontWeight: "600" },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
});