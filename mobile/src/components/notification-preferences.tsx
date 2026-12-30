import { StyleSheet, View, Text, Pressable, ActivityIndicator, Switch } from "react-native";
import { useEffect, useState, useCallback } from "react";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import type { NotificationType } from "@/types/notification.types";
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreferences as Preferences,
} from "@/services/notification-preference.service";

const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  listing_submitted: "Listing submitted",
  payment_confirmed: "Payment confirmed",
  moderation_approved: "Listing approved",
  moderation_rejected: "Listing rejected",
  corrections_requested: "Corrections requested",
  listing_expiry: "Listing expiring",
  renewal: "Renewal",
  account_event: "Account event",
  saved_search_match: "Saved search match",
  comment_received: "New comment",
  reply_received: "New reply",
  comment_moderation: "Comment moderated",
};

const NOTIFICATION_TYPES = Object.keys(NOTIFICATION_TYPE_LABELS) as NotificationType[];

export function NotificationPreferences({ username }: { username: string }) {
  const colors = useColors();
  const styles = createStyles(colors);

  const [preferences, setPreferences] = useState<Preferences>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await getNotificationPreferences(username);
        if (cancelled) return;
        if (!result.ok) {
          setError(result.error?.message ?? "Failed to load");
        } else {
          setPreferences(result.data ?? {});
        }
      } catch {
        if (!cancelled) setError("Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [username]);

  const togglePreference = useCallback(
    async (type: NotificationType, enabled: boolean) => {
      setError(null);
      setSavingKey(type);
      const previous = preferences;
      const updated = { ...preferences, [type]: enabled };
      setPreferences(updated);

      try {
        const result = await updateNotificationPreferences(username, updated);
        if (!result.ok) {
          setError(result.error?.message ?? "Failed to save");
          setPreferences(previous);
        }
      } catch {
        setError("Failed to save");
        setPreferences(previous);
      } finally {
        setSavingKey(null);
      }
    },
    [preferences, username],
  );

  if (loading) {
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notification preferences</Text>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Notification preferences</Text>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {NOTIFICATION_TYPES.map((type) => {
        const isEnabled = preferences[type] !== false;
        const isSaving = savingKey === type;
        return (
          <View key={type} style={styles.row}>
            <Text style={styles.rowLabel}>{NOTIFICATION_TYPE_LABELS[type]}</Text>
            <Switch
              value={isEnabled}
              onValueChange={(val) => void togglePreference(type, val)}
              disabled={isSaving}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.surface}
            />
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  section: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
    padding: spacing[3],
    gap: spacing[2],
  },
  sectionTitle: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  errorText: {
    fontSize: typography.bodySm,
    color: c.error,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
    paddingVertical: spacing[2],
  },
  rowLabel: {
    fontSize: typography.body,
    color: c.text,
    fontWeight: "500",
    flex: 1,
  },
});