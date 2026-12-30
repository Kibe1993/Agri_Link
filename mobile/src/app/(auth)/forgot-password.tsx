import { useEffect } from "react";
import { StyleSheet, View, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { spacing, typography, radius, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Mail } from "lucide-react-native";
import { Button } from "@/components/primitives/button";

/**
 * Forgot Password screen.
 *
 * In Clerk Expo's native SDK, the password reset flow is built into the
 * sign-in `AuthView` — tapping "Forgot password?" on the sign-in screen
 * handles the entire reset flow natively. This screen serves as a landing
 * page that directs users back to sign-in where they can access the
 * built-in reset flow.
 */
export default function ForgotPasswordScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => {
      router.replace("/(auth)/sign-in");
    }, 3000);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Mail size={32} color={colors.primary} />
        </View>
        <Text style={styles.title}>Forgot Password</Text>
        <Text style={styles.body}>
          Password reset is handled through the sign-in screen. Tap
          "Forgot password?" on the sign-in screen to reset your password.
        </Text>
        <Text style={styles.redirectNote}>
          Redirecting to sign-in...
        </Text>
        <Button
          label="Go to sign in"
          onPress={() => router.replace("/(auth)/sign-in")}
          fullWidth
          style={{ marginTop: spacing[5] }}
        />
      </View>
    </SafeAreaView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[5],
    gap: spacing[3],
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: c.secondaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: c.primary,
  },
  body: {
    fontSize: typography.body,
    color: c.textSecondary,
    textAlign: "center",
    lineHeight: typography.body * typography.lineHeightRelaxed,
  },
  redirectNote: {
    fontSize: typography.bodySm,
    color: c.textSecondary,
    fontStyle: "italic",
  },
});