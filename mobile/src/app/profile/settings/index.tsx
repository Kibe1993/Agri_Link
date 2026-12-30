import { StyleSheet, View, Text, Pressable, ScrollView, Alert, Switch } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { useUser } from "@clerk/expo";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { useTheme } from "@/styles/theme-context";
import { ChevronRight, Trash2, Phone, MessageCircle, Sun, Moon } from "lucide-react-native";
import { useProfile } from "@/lib/query/hooks/use-profile";
import { LoadingState, ErrorState } from "@/components/primitives/states";
import { NotificationPreferences } from "@/components/notification-preferences";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useUser();
  const username = user?.username ?? null;
  const { data: profile, isLoading, isError, error } = useProfile(username);
  const { mode, toggleTheme, colors: themeColors } = useTheme();

  if (isLoading) {
    return <View style={styles.container}><LoadingState label="Loading settings..." /></View>;
  }
  if (isError) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load" message={error?.message} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
      {username && <NotificationPreferences username={username} />}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            {mode === "dark" ? <Moon size={20} color={themeColors.citron} /> : <Sun size={20} color={themeColors.citron} />}
            <Text style={styles.rowLabel}>Dark mode</Text>
          </View>
          <Switch
            value={mode === "dark"}
            onValueChange={toggleTheme}
            trackColor={{ false: themeColors.border, true: themeColors.citron16 }}
            thumbColor={mode === "dark" ? themeColors.citron : themeColors.surface}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Contact preferences</Text>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Phone size={20} color={colors.primary} />
            <Text style={styles.rowLabel}>Telephone</Text>
          </View>
          <Text style={styles.rowValue}>Enabled</Text>
        </View>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <MessageCircle size={20} color={colors.primary} />
            <Text style={styles.rowLabel}>WhatsApp</Text>
          </View>
          <Text style={styles.rowValue}>Enabled</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Link href="/profile/settings/delete" asChild>
          <Pressable style={styles.dangerRow}>
            <View style={styles.rowLeft}>
              <Trash2 size={20} color={colors.error} />
              <Text style={[styles.rowLabel, { color: colors.error }]}>Delete account</Text>
            </View>
            <ChevronRight size={18} color={colors.error} />
          </Pressable>
        </Link>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], gap: spacing[4] },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  sectionTitle: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    padding: spacing[3],
    paddingBottom: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing[3],
    minHeight: layout.touchTargetMin,
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  rowLabel: { fontSize: typography.body, color: colors.text, fontWeight: "500" },
  rowValue: { fontSize: typography.bodySm, color: colors.textSecondary },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing[3],
    minHeight: layout.touchTargetMin,
  },
});