import { useState, useCallback } from "react";
import { StyleSheet, View, Text, Pressable, ScrollView, Alert, TextInput } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";
import { useMutation } from "@tanstack/react-query";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { AlertTriangle } from "lucide-react-native";
import { Button } from "@/components/primitives/button";
import { getApiClient } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";

async function deleteAccount(): Promise<void> {
  await getApiClient().post(endpoints.accountDelete, { confirm: "DELETE" });
}

export default function DeleteAccountScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const { signOut } = useAuth();
  const [confirmText, setConfirmText] = useState("");
  const [agreed, setAgreed] = useState(false);

  const mutation = useMutation({
    mutationFn: deleteAccount,
    onSuccess: async () => {
      Alert.alert("Account deleted", "Your account has been permanently deleted.", [
        {
          text: "OK",
          onPress: async () => {
            await signOut();
            router.replace("/(auth)/sign-in");
          },
        },
      ]);
    },
    onError: (error: Error) => {
      const message = error.message.includes("409")
        ? "Account deletion conflicted. You may have active listings or pending transactions."
        : error.message;
      Alert.alert("Deletion failed", message);
    },
  });

  const handleDelete = useCallback(() => {
    Alert.alert(
      "Final confirmation",
      "This will permanently delete your account, listings, and data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete forever",
          style: "destructive",
          onPress: () => mutation.mutate(),
        },
      ],
    );
  }, [mutation]);

  const canSubmit = agreed && confirmText === "DELETE" && !mutation.isPending;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.warningCard}>
        <AlertTriangle size={32} color={colors.error} />
        <Text style={styles.warningTitle}>Permanent action</Text>
        <Text style={styles.warningText}>
          Deleting your account will permanently remove your profile, all listings,
          payment history, and saved items. This action cannot be undone.
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>What happens</Text>
        <Text style={styles.bullet}>• Your profile is immediately deactivated</Text>
        <Text style={styles.bullet}>• All active listings are removed from the marketplace</Text>
        <Text style={styles.bullet}>• Payment history is retained for legal compliance</Text>
        <Text style={styles.bullet}>• You will be signed out immediately</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Confirm deletion</Text>
        <Text style={styles.instruction}>
          Type <Text style={styles.codeWord}>DELETE</Text> below to confirm:
        </Text>
        <Pressable
          style={[
            styles.confirmInput,
            confirmText === "DELETE" && styles.confirmInputMatch,
          ]}
        >
          <Text
            style={[
              styles.confirmInputText,
              confirmText ? styles.confirmInputFilled : {},
            ]}
          >
            {confirmText || "Type DELETE here"}
          </Text>
        </Pressable>
        <TextInput
          style={styles.hiddenInput}
          value={confirmText}
          onChangeText={setConfirmText}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </View>

      <Pressable
        style={styles.checkboxRow}
        onPress={() => setAgreed((v) => !v)}
        hitSlop={8}
      >
        <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
          {agreed ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
        <Text style={styles.checkboxLabel}>
          I understand this action is permanent and cannot be undone
        </Text>
      </Pressable>

      <Button
        label={mutation.isPending ? "Deleting..." : "Delete my account"}
        onPress={handleDelete}
        disabled={!canSubmit}
        fullWidth
        variant="danger"
        style={{ marginTop: spacing[4] }}
      />

      <Button
        label="Cancel"
        onPress={() => router.back()}
        variant="outline"
        fullWidth
        style={{ marginTop: spacing[2] }}
      />
    </ScrollView>
  );
}


const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[4] },
  warningCard: {
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[5],
    backgroundColor: c.errorBg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.error,
  },
  warningTitle: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.error,
  },
  warningText: {
    fontSize: typography.bodySm,
    color: c.errorText,
    textAlign: "center",
    lineHeight: typography.bodySm * typography.lineHeightRelaxed,
  },
  section: {
    gap: spacing[2],
    backgroundColor: c.surface,
    borderRadius: radius.md,
    padding: spacing[4],
    borderWidth: 1,
    borderColor: c.border,
  },
  sectionTitle: {
    fontSize: typography.body,
    fontWeight: "700",
    color: c.text,
  },
  bullet: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    lineHeight: typography.bodySm * typography.lineHeightRelaxed,
  },
  instruction: {
    fontSize: typography.bodySm,
    color: c.text,
  },
  codeWord: {
    fontWeight: "700",
    color: c.error,
    letterSpacing: 1,
  },
  confirmInput: {
    borderWidth: 2,
    borderColor: c.border,
    borderRadius: radius.md,
    padding: spacing[3],
    backgroundColor: c.ivory,
  },
  confirmInputMatch: {
    borderColor: c.error,
  },
  confirmInputText: {
    fontSize: typography.body,
    color: c.textSecondary,
    letterSpacing: 2,
  },
  confirmInputFilled: {
    color: c.text,
    fontWeight: "700",
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    width: 1,
    height: 1,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    padding: spacing[2],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: c.error,
    borderColor: c.error,
  },
  checkmark: {
    color: c.surface,
    fontWeight: "700",
    fontSize: 16,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: typography.bodySm,
    color: c.text,
  },
});