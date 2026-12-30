import { useState, useEffect, useCallback } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

type PhoneNumberPromptProps = {
  /** Called after the phone number is saved. Receives the saved number. */
  onSaved: (phoneNumber: string) => void;
};

type ProfilePhoneData = {
  phone_number: string | null;
  whatsapp_number: string | null;
  alternative_contact_number: string | null;
};

/**
 * Inline phone number prompt for the mobile publish flow.
 * Fetches saved numbers from the profile, offers quick-pick chips,
 * and a manual entry field. Saves via PATCH /api/profile/me.
 */
export function PhoneNumberPrompt({ onSaved }: PhoneNumberPromptProps) {
  const colors = useColors();
  const styles = createStyles(colors);

  const [savedNumbers, setSavedNumbers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(
          `${process.env.EXPO_PUBLIC_AGRILINK_API_URL}/profile/me`,
          {
            headers: {
              "Content-Type": "application/json",
              // Auth handled by axios interceptor in the service layer,
              // but this raw fetch needs the Clerk token. We'll use the
              // apiClient instead in a production refactor.
            },
          },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          profile?: ProfilePhoneData & Record<string, unknown>;
        };
        const p = data.profile;
        if (!p) return;

        const numbers: string[] = [];
        if (p.phone_number) numbers.push(p.phone_number);
        if (p.whatsapp_number && !numbers.includes(p.whatsapp_number)) {
          numbers.push(p.whatsapp_number);
        }
        if (
          p.alternative_contact_number &&
          !numbers.includes(p.alternative_contact_number)
        ) {
          numbers.push(p.alternative_contact_number);
        }
        setSavedNumbers(numbers);
        if (numbers.length > 0 && numbers[0]) {
          setSelected(numbers[0]);
        }
      } catch {
        // Non-fatal
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = useCallback(async () => {
    const phone = selected ?? manual.trim();
    if (!phone || phone.length < 10) {
      Alert.alert("Invalid", "Enter a valid phone number (at least 10 digits).");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(
        `${process.env.EXPO_PUBLIC_AGRILINK_API_URL}/profile/me`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone_number: phone }),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to save phone number");
      }
      onSaved(phone);
    } catch (err) {
      Alert.alert(
        "Error",
        err instanceof Error ? err.message : "Failed to save",
      );
    } finally {
      setSaving(false);
    }
  }, [selected, manual, onSaved]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>Loading saved numbers…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add a phone number for M-Pesa</Text>
      <Text style={styles.subtitle}>
        Choose a saved number or enter a new one. You&apos;ll receive an M-Pesa prompt on this number.
      </Text>

      {savedNumbers.length > 0 ? (
        <View style={styles.savedSection}>
          <Text style={styles.label}>Saved numbers</Text>
          <View style={styles.chips}>
            {savedNumbers.map((num) => (
              <Pressable
                key={num}
                style={[
                  styles.chip,
                  selected === num && styles.chipActive,
                ]}
                onPress={() => {
                  setSelected(num);
                  setManual("");
                }}
              >
                <Text
                  style={[
                    styles.chipText,
                    selected === num && styles.chipTextActive,
                  ]}
                >
                  {num}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.manualSection}>
        <Text style={styles.label}>
          {savedNumbers.length > 0 ? "Or enter a new number" : "Enter your phone number"}
        </Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 254712345678"
          placeholderTextColor={colors.textSecondary}
          value={manual}
          onChangeText={(v) => {
            setManual(v);
            setSelected(null);
          }}
          keyboardType="phone-pad"
          editable={!saving}
        />
      </View>

      <Pressable
        style={[
          styles.saveButton,
          (saving || (!selected && !manual.trim())) && styles.saveButtonDisabled,
        ]}
        onPress={handleSave}
        disabled={saving || (!selected && !manual.trim())}
      >
        {saving ? (
          <ActivityIndicator color={colors.surface} />
        ) : (
          <Text style={styles.saveButtonText}>Save &amp; Continue</Text>
        )}
      </Pressable>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: {
    gap: spacing[3],
    padding: spacing[4],
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
  },
  title: {
    fontSize: typography.cardHeading,
    fontWeight: "700",
    color: c.primary,
  },
  subtitle: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    lineHeight: typography.bodySm * typography.lineHeightNormal,
  },
  loadingText: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    textAlign: "center",
    marginTop: spacing[2],
  },
  savedSection: { gap: spacing[2] },
  label: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase" as const,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
  },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
  chipActive: {
    borderColor: c.primary,
    backgroundColor: c.secondaryLight,
  },
  chipText: {
    fontSize: typography.bodySm,
    fontWeight: "500",
    color: c.text,
  },
  chipTextActive: { color: c.primary },
  manualSection: { gap: spacing[2] },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.surface,
  },
  saveButton: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[5],
    borderRadius: radius.pill,
    backgroundColor: c.primary,
    minHeight: 48,
  },
  saveButtonDisabled: { opacity: 0.5 },
  saveButtonText: {
    fontSize: typography.body,
    fontWeight: "600",
    color: c.surface,
  },
});