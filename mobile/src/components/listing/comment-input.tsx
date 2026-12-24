import { StyleSheet, View, TextInput, Pressable } from "react-native";
import { useState, useCallback } from "react";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { Send } from "lucide-react-native";

type Props = {
  onSubmit: (body: string) => void;
  isPending?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
};

export function CommentInput({ onSubmit, isPending, placeholder = "Write a comment...", autoFocus }: Props) {
  const [body, setBody] = useState("");

  const handleSubmit = useCallback(() => {
    const trimmed = body.trim();
    if (!trimmed || isPending) return;
    onSubmit(trimmed);
    setBody("");
  }, [body, isPending, onSubmit]);

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={body}
        onChangeText={setBody}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        multiline
        maxLength={5000}
        autoFocus={autoFocus}
        editable={!isPending}
      />
      <Pressable
        style={[styles.sendButton, (!body.trim() || isPending) && styles.sendButtonDisabled]}
        onPress={handleSubmit}
        disabled={!body.trim() || isPending}
      >
        <Send size={18} color={colors.surface} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: spacing[2],
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.body,
    color: colors.text,
    backgroundColor: colors.surface,
    minHeight: 44,
    maxHeight: 120,
  },
  sendButton: {
    width: layout.touchTargetMin,
    height: layout.touchTargetMin,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: { opacity: 0.5 },
});