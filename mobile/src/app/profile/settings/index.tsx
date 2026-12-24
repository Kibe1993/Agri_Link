import { StyleSheet, View, Text, Pressable, ScrollView, Alert } from "react-native";
import { Link, useRouter } from "expo-router";
import { useUser } from "@clerk/expo";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { ChevronRight, Trash2, Bell, Phone, MessageCircle } from "lucide-react-native";
import { useProfile } from "@/lib/query/hooks/use-profile";
import { LoadingState, ErrorState } from "@/components/primitives/states";

export default function SettingsScreen() {
  const { user } = useUser();
  const username = user?.username ?? null;
  const { data: profile, isLoading, isError, error } = useProfile(username);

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        <View style={styles.row}>
          <View style={styles.rowLeft}>
            <Bell size={20} color={colors.primary} />
            <Text style={styles.rowLabel}>Push notifications</Text>
          </View>
          <Text style={styles.rowValue}>On</Text>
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