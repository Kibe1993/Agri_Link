import { StyleSheet, View, Text, Pressable, ScrollView, Alert, Linking, Image } from "react-native";
import { Link, useRouter } from "expo-router";
import { useCallback, type ComponentProps } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth, useUser } from "@clerk/expo";
import {
  spacing,
  typography,
  radius,
  shadows,
  layout,
  type ColorTokens,
} from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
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
  Phone,
  Mail,
  MapPin,
} from "lucide-react-native";
import { useMyProfile, useMyCreditBalance } from "@/lib/query/hooks/use-profile";
import { useCounties } from "@/lib/query/hooks/use-counties";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { isAdminRole } from "@/lib/clerk/onboarding-gate";
import { getEnv } from "@/lib/env";
import { LoadingState, ErrorState, EmptyState } from "@/components/primitives/states";
import type { County } from "@/types/auth.types";

export default function ProfileScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Mirror the floating dock geometry from (tabs)/_layout.tsx:
  //   dockBottom = insets.bottom > 0 ? insets.bottom + 4 : 24
  //   dock height = layout.bottomNavHeight
  // dockPadding must clear the dock's top edge (dockBottom + height) + a tappable buffer.
  const dockBottom = insets.bottom > 0 ? insets.bottom + 4 : 24;
  const dockPadding = dockBottom + layout.bottomNavHeight + 16;
  const { signOut } = useAuth();
  const { user } = useUser();
  const session = useSessionRestore();
  const userId = user?.id ?? null;

  const { data: profile, isLoading, isError, error } = useMyProfile(userId);
  const { data: creditBalance } = useMyCreditBalance(userId);
  const { data: counties = [] } = useCounties();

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

  const handleOpenAdmin = useCallback(() => {
    const adminUrl = getEnv().EXPO_PUBLIC_ADMIN_URL;
    if (!adminUrl) {
      Alert.alert(
        "Admin unavailable",
        "The admin dashboard URL is not configured for this build.",
      );
      return;
    }
    void Linking.openURL(adminUrl);
  }, []);

  if (session.state === "loading" || isLoading) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <LoadingState label="Loading profile..." />
      </View>
    );
  }

  if (session.state === "unauthenticated") {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing[6] }]}>
        <EmptyState
          title="Not signed in"
          message="Sign in or create an account to manage your listings, credits, and profile."
        />
        <View style={styles.authButtonRow}>
          <Link href="/(auth)/sign-in" asChild>
            <Pressable style={styles.signInButton}>
              <Text style={styles.signInButtonText}>Sign in</Text>
            </Pressable>
          </Link>
          <Link href="/(auth)/sign-up" asChild>
            <Pressable style={styles.signUpButton}>
              <Text style={styles.signUpButtonText}>Sign up</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    );
  }


  if (isError || !profile) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: "center", alignItems: "center", paddingHorizontal: spacing[6] }]}>
        <ErrorState
          title="Failed to load profile"
          message={error?.message}
        />
        <View style={styles.authButtonRow}>
          <Link href="/(auth)/sign-in" asChild>
            <Pressable style={styles.signInButton}>
              <Text style={styles.signInButtonText}>Sign in</Text>
            </Pressable>
          </Link>
          <Link href="/(auth)/sign-up" asChild>
            <Pressable style={styles.signUpButton}>
              <Text style={styles.signUpButtonText}>Sign up</Text>
            </Pressable>
          </Link>
        </View>
      </View>
    );
  }

  const displayName = profile.full_name ?? user?.fullName ?? profile.username ?? "User";
  const initials = displayName.charAt(0).toUpperCase();
  const isAdmin = isAdminRole(session.role);
  const adminRoleLabel = isAdmin && session.role
    ? session.role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
    : null;
  const roleLabel = adminRoleLabel
    ?? (profile.account_type
      ? profile.account_type.replace(/_/g, " ")
      : "Member");
  const isVerified = profile.commercial_onboarding_completed;
  const balance = creditBalance?.balance ?? 0;

  const countyName = profile.county_id
    ? (counties as County[]).find((c) => c.id === profile.county_id)?.name ?? null
    : null;
  const locationParts = [
    profile.locality,
    countyName,
  ].filter(Boolean) as string[];
  const hasLocation = locationParts.length > 0;
  const hasBio = !!profile.profile_description;
  const hasPhone = !!profile.phone_number;
  const hasEmail = !!profile.email;
  const hasContact = hasPhone || hasEmail;

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={[styles.content, { paddingBottom: dockPadding }]}>
      {/* Header card with avatar, name, location, bio */}
      <View style={styles.headerCard}>
        <View style={styles.headerRow}>
          <View style={styles.avatar}>
            {profile.profile_image_url ? (
              <Image
                source={{ uri: profile.profile_image_url }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarText}>{initials}</Text>
            )}
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.role}>{roleLabel}</Text>
            <View style={styles.badgeRow}>
              {isAdmin ? (
                <View style={styles.adminBadge}>
                  <ShieldCheck size={12} color={colors.surface} />
                  <Text style={styles.adminText}>Admin</Text>
                </View>
              ) : null}
              {isVerified ? (
                <View style={styles.verifiedBadge}>
                  <BadgeCheck size={12} color={colors.successText} />
                  <Text style={styles.verifiedText}>Verified</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {/* Overview section: location + bio */}
        {hasLocation || hasBio ? (
          <View style={styles.overview}>
            {hasLocation ? (
              <View style={styles.overviewRow}>
                <MapPin size={16} color={colors.textSecondary} />
                <Text style={styles.overviewText}>{locationParts.join(", ")}</Text>
              </View>
            ) : null}
            {hasBio ? (
              <Text style={styles.bio}>{profile.profile_description}</Text>
            ) : null}
          </View>
        ) : null}

        {/* Contact info */}
        {hasContact ? (
          <View style={styles.contactSection}>
            {hasPhone ? (
              <View style={styles.contactRow}>
                <Phone size={16} color={colors.textSecondary} />
                <Text style={styles.contactText}>{profile.phone_number}</Text>
              </View>
            ) : null}
            {hasEmail ? (
              <View style={styles.contactRow}>
                <Mail size={16} color={colors.textSecondary} />
                <Text style={styles.contactText}>{profile.email}</Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Credit balance */}
      <View style={styles.creditCard}>
        <View style={styles.creditCardLeft}>
          <CreditCard size={20} color={colors.surface} />
          <Text style={styles.creditLabel}>Credit balance</Text>
        </View>
        <Text style={styles.creditValue}>{balance}</Text>
      </View>

      {/* Admin section */}
      {isAdmin ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Administration</Text>
          <Pressable style={styles.menuRow} onPress={handleOpenAdmin}>
            <View style={styles.menuRowLeft}>
              <ShieldCheck size={20} color={colors.primary} />
              <Text style={styles.menuLabel}>Admin Dashboard</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      {/* Account section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        <MenuRow icon={Pencil} label="Edit profile" onPress={() => router.push("/profile/edit")} />
        <MenuRow icon={Package} label="My listings" onPress={() => router.push("/profile/listings")} />
        <MenuRow icon={Heart} label="Saved listings" onPress={() => router.push("/profile/saved")} />
      </View>

      {/* Financial section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Financial</Text>
        <MenuRow icon={CreditCard} label="Credits" onPress={() => router.push("/profile/credits")} />
        <MenuRow icon={Receipt} label="Payment history" onPress={() => router.push("/profile/payments")} />
      </View>

      {/* App section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App</Text>
        <MenuRow icon={Bell} label="Notifications" onPress={() => router.push("/(tabs)/notifications")} />
        <MenuRow icon={Settings} label="Settings" onPress={() => router.push("/profile/settings")} />
      </View>

      {/* Sign out */}
      <Pressable style={[styles.logoutRow, { marginBottom: insets.bottom + spacing[2] }]} onPress={handleLogout}>
        <LogOut size={20} color={colors.error} />
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

function MenuRow({
  icon: Icon,
  label,
  ...pressableProps
}: {
  icon: typeof ChevronRight;
  label: string;
} & Omit<ComponentProps<typeof Pressable>, "style">) {
  const colors = useColors();
  const styles = createStyles(colors);
  return (
    <Pressable style={styles.menuRow} {...pressableProps}>
      <View style={styles.menuRowLeft}>
        <Icon size={20} color={colors.primary} />
        <Text style={styles.menuLabel}>{label}</Text>
      </View>
      <ChevronRight size={18} color={colors.textSecondary} />
    </Pressable>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[4] },

  // Header card
  headerCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    ...shadows.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[4],
    padding: spacing[4],
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  avatarImage: { width: 72, height: 72, resizeMode: "cover" },
  avatarText: { fontSize: 28, fontWeight: "700", color: c.surface },
  headerInfo: { flex: 1, gap: 2 },
  name: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  role: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    textTransform: "capitalize",
  },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: spacing[2], marginTop: 4 },

  // Overview (location + bio)
  overview: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    gap: spacing[2],
  },
  overviewRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  overviewText: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    flex: 1,
  },
  bio: {
    fontSize: typography.bodySm,
    color: c.text,
    lineHeight: typography.bodySm * typography.lineHeightNormal,
  },

  // Contact info
  contactSection: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
    paddingTop: spacing[2],
    gap: spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: c.border,
  },
  contactRow: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  contactText: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    flex: 1,
  },

  // Badges
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: c.successBg,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  verifiedText: { fontSize: typography.metadata, color: c.successText, fontWeight: "600" },
  adminBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: c.primary,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  adminText: { fontSize: typography.metadata, color: c.surface, fontWeight: "600" },

  // Credit card
  creditCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing[4],
    backgroundColor: c.primary,
    borderRadius: radius.lg,
    ...shadows.md,
  },
  creditCardLeft: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
  creditLabel: { fontSize: typography.bodySm, color: c.surface, opacity: 0.9 },
  creditValue: { fontSize: 28, fontWeight: "700", color: c.surface },

  // Sections
  section: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: typography.metadata,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[1],
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    minHeight: layout.touchTargetMin,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: c.border,
  },
  menuRowLeft: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  menuLabel: { fontSize: typography.body, color: c.text, fontWeight: "500" },

  // Sign out
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.error,
    minHeight: layout.touchTargetMin,
  },
  logoutText: { fontSize: typography.body, color: c.error, fontWeight: "600" },
  signInButton: {
    backgroundColor: c.primary,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[5],
    borderRadius: radius.md,
  },
  signInButtonText: { fontSize: typography.body, color: c.surface, fontWeight: "600" },
  signUpButton: {
    backgroundColor: c.surface,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[5],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.primary,
  },
  signUpButtonText: { fontSize: typography.body, color: c.primary, fontWeight: "600" },
  authButtonRow: {
    flexDirection: "row",
    gap: spacing[3],
    justifyContent: "center",
    marginTop: spacing[4],
  },
});