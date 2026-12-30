import { StyleSheet, View, Text, Pressable, Modal, ScrollView, TextInput } from "react-native";
import { useState, useCallback } from "react";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Button } from "@/components/primitives/button";
import { X } from "lucide-react-native";
import { useReportComment } from "@/lib/query/hooks/use-interactions";
import type { CommentReportReason } from "@/types/interaction.types";

const REPORT_REASONS: { value: CommentReportReason; label: string }[] = [
  { value: "unrelated_advertisement", label: "Unrelated advertisement" },
  { value: "spam", label: "Spam" },
  { value: "fraudulent_promotion", label: "Fraudulent promotion" },
  { value: "harassment", label: "Harassment" },
  { value: "abuse", label: "Abuse" },
  { value: "misleading_information", label: "Misleading information" },
  { value: "inappropriate_content", label: "Inappropriate content" },
  { value: "other", label: "Other" },
];

type Props = {
  commentId: string;
  visible: boolean;
  onClose: () => void;
};

export function ReportCommentModal({ commentId, visible, onClose }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
  const [selectedReason, setSelectedReason] = useState<CommentReportReason | null>(null);
  const [description, setDescription] = useState("");
  const reportMutation = useReportComment();

  const handleSubmit = useCallback(() => {
    if (!selectedReason) return;
    reportMutation.mutate(
      {
        commentId,
        input: {
          reason: selectedReason,
          description: description.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          setSelectedReason(null);
          setDescription("");
          onClose();
        },
      },
    );
  }, [selectedReason, description, commentId, reportMutation, onClose]);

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
            <Text style={styles.title}>Report Comment</Text>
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

            <Text style={styles.label}>Details (optional)</Text>
            <TextInput
              style={styles.input}
              value={description}
              onChangeText={setDescription}
              placeholder="Provide additional context..."
              placeholderTextColor={colors.textSecondary}
              multiline
              maxLength={1000}
              textAlignVertical="top"
            />
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label="Submit Report"
              onPress={handleSubmit}
              disabled={!selectedReason || reportMutation.isPending}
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