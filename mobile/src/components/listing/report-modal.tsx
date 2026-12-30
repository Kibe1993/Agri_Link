import { StyleSheet, View, Text, Pressable, Modal, ScrollView, TextInput } from "react-native";
import { useState, useCallback } from "react";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { X } from "lucide-react-native";
import { apiPost } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";

const REPORT_REASONS: { value: string; label: string }[] = [
  { value: "inaccurate_description", label: "Inaccurate description" },
  { value: "prohibited_item", label: "Prohibited item" },
  { value: "spam_or_fraud", label: "Spam or fraud" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "price_manipulation", label: "Price manipulation" },
  { value: "counterfeit_goods", label: "Counterfeit goods" },
  { value: "other", label: "Other" },
];

type Props = {
  listingId: string;
  visible: boolean;
  onClose: () => void;
};

export function ReportModal({ listingId, visible, onClose }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!selectedReason || description.trim().length < 10) return;
    setIsSubmitting(true);
    try {
      await apiPost(endpoints.listingReport(listingId), {
        reason: selectedReason,
        description: description.trim(),
      });
      setSelectedReason(null);
      setDescription("");
      onClose();
    } catch {
      // error handled silently
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedReason, description, listingId, onClose]);

  const handleClose = useCallback(() => {
    setSelectedReason(null);
    setDescription("");
    onClose();
  }, [onClose]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Report Listing</Text>
            <Pressable style={styles.closeButton} onPress={handleClose}>
              <X size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Text style={styles.label}>Reason *</Text>
            <View style={styles.reasonList}>
              {REPORT_REASONS.map((reason) => {
                const selected = selectedReason === reason.value;
                return (
                  <Pressable
                    key={reason.value}
                    style={[styles.reasonChip, selected && styles.reasonChipActive]}
                    onPress={() => setSelectedReason(reason.value)}
                  >
                    <Text style={[styles.reasonText, selected && styles.reasonTextActive]}>
                      {reason.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Details * (min 10 characters)</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Provide additional context..."
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={2000}
              textAlignVertical="top"
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label="Submit Report"
              onPress={handleSubmit}
              disabled={!selectedReason || description.trim().length < 10 || isSubmitting}
              fullWidth
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: c.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: "85%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  closeButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  scroll: { padding: spacing[4] },
  scrollContent: { gap: spacing[3] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: c.text },
  reasonList: { gap: spacing[2] },
  reasonChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    backgroundColor: c.ivory,
    minHeight: layout.touchTargetMin,
    justifyContent: "center",
  },
  reasonChipActive: { borderColor: c.primary, backgroundColor: c.secondaryLight },
  reasonText: { fontSize: typography.bodySm, color: c.text },
  reasonTextActive: { color: c.primary, fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.ivory,
    minHeight: 80,
    textAlignVertical: "top",
  },
  footer: { padding: spacing[3], borderTopWidth: 1, borderTopColor: c.border },
});