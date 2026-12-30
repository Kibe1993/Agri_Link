import { StyleSheet, View, TextInput, Pressable } from "react-native";
import { useState, useCallback } from "react";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Send } from "lucide-react-native";

type Props = {
  onSubmit: (body: string) => void;
  isPending?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
};

export function CommentInput({ onSubmit, isPending, placeholder = "Write a comment...", autoFocus }: Props) {
  const colors = useColors();
  const styles = createStyles(colors);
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

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: spacing[2],
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.surface,
    minHeight: 44,
    maxHeight: 120,
  },
  sendButton: {
    width: layout.touchTargetMin,
    height: layout.touchTargetMin,
    borderRadius: radius.pill,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: { opacity: 0.5 },
});