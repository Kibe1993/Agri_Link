import { StyleSheet, View, Text, Pressable, ScrollView, Alert } from "react-native";
import { Link, useRouter } from "expo-router";
import { useCallback } from "react";
import { useAuth, useUser } from "@clerk/expo";
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
  layout,
} from "@/styles/tokens";
import {
  LogOut,
  ChevronRight,
  Heart,
  CreditCard,
  Receipt,
  Settings,
  Bell,
  Package,
  Pencil,
  BadgeCheck,
  ShieldCheck,
} from "lucide-react-native";
import { useProfile, useCreditBalance } from "@/lib/query/hooks/use-profile";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";

export default function ProfileScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const { user } = useUser();
  const session = useSessionRestore();
  const username = user?.username ?? null;

  const { data: profile, isLoading, isError, error } = useProfile(username);
  const { data: creditBalance } = useCreditBalance(username);

  const handleLogout = useCallback(() => {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/(auth)/sign-in");
        },
      },
    ]);
  }, [signOut, router]);

  if (session.state === "loading" || isLoading) {
    return (
      <View style={styles.container}>
        <LoadingState label="Loading profile..." />
      </View>
    );
  }

  if (session.state === "unauthenticated") {
    return (
      <View style={styles.container}>
        <EmptyState
          title="Not signed in"
          message="Sign in to manage your account"
        />
        <Link href="/(auth)/sign-in" asChild>
          <Pressable style={styles.signInButton}>
            <Text style={styles.signInButtonText}>Sign in</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  if (isError || !profile) {
    return (
      <View style={styles.container}>
        <ErrorState
          title="Failed to load profile"
          message={error?.message}
        />
      </View>
    );
  }

  const displayName = profile.full_name ?? user?.fullName ?? username ?? "User";
  const initials = displayName.charAt(0).toUpperCase();
  const roleLabel = profile.account_type
    ? profile.account_type.replace(/_/g, " ")
    : "Member";
  const isVerified = profile.commercial_onboarding_completed;
  const balance = creditBalance?.balance ?? 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          {profile.profile_image_url ? (
            <Text style={styles.avatarText}>{initials}</Text>
          ) : (
            <Text style={styles.avatarText}>{initials}</Text>
          )}
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.role}>{roleLabel}</Text>
          {isVerified ? (
            <View style={styles.verifiedBadge}>
              <BadgeCheck size={14} color={colors.success} />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.creditCard}>
        <View style={styles.creditCardLeft}>
          <CreditCard size={20} color={colors.surface} />
          <Text style={styles.creditLabel}>Credit balance</Text>
        </View>
        <Text style={styles.creditValue}>{balance}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <Link href="/profile/edit" asChild>
          <MenuRow icon={Pencil} label="Edit profile" />
        </Link>
        <Link href="/profile/listings" asChild>
          <MenuRow icon={Package} label="My listings" />
        </Link>
        <Link href="/profile/saved" asChild>
          <MenuRow icon={Heart} label="Saved listings" />
        </Link>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Financial</Text>
        <Link href="/profile/credits" asChild>
          <MenuRow icon={CreditCard} label="Credits" />
        </Link>
        <Link href="/profile/payments" asChild>
          <MenuRow icon={Receipt} label="Payment history" />
        </Link>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App</Text>
        <Link href="/(tabs)/notifications" asChild>
          <MenuRow icon={Bell} label="Notifications" />
        </Link>
        <Link href="/profile/settings" asChild>
          <MenuRow icon={Settings} label="Settings" />
        </Link>
      </View>

      <Pressable style={styles.logoutRow} onPress={handleLogout}>
        <LogOut size={20} color={colors.error} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function MenuRow({
  icon: Icon,
  label,
}: {
  icon: typeof ChevronRight;
  label: string;
}) {
  return (
    <Pressable style={styles.menuRow}>
      <View style={styles.menuRowLeft}>
        <Icon size={20} color={colors.primary} />
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[4] },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[4],
    padding: spacing[4],
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 28, fontWeight: "700", color: colors.surface },
  headerInfo: { flex: 1, gap: 2 },
  name: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  role: { fontSize: typography.bodySm, color: colors.textSecondary, textTransform: "capitalize" },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
    backgroundColor: colors.successBg,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
    alignSelf: "flex-start",
  },
  verifiedText: { fontSize: typography.metadata, color: colors.successText, fontWeight: "600" },
  creditCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing[4],
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    ...shadows.md,
  },
  creditCardLeft: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  creditLabel: { fontSize: typography.bodySm, color: colors.surface, opacity: 0.9 },
  creditValue: { fontSize: 28, fontWeight: "700", color: colors.surface },
  section: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing[1],
    paddingHorizontal: spacing[2],
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    minHeight: layout.touchTargetMin,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  menuRowLeft: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  menuLabel: { fontSize: typography.body, color: colors.text, fontWeight: "500" },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.error,
    minHeight: layout.touchTargetMin,
  },
  logoutText: { fontSize: typography.body, color: colors.error, fontWeight: "600" },
  signInButton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[5],
    borderRadius: radius.md,
    alignSelf: "center",
    marginTop: spacing[4],
  },
  signInButtonText: { fontSize: typography.body, color: colors.surface, fontWeight: "600" },
});