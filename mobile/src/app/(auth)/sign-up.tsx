import { StyleSheet, View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AuthView } from "@clerk/expo/native-components";
import { usePostAuthRedirect } from "@/lib/clerk/use-post-auth-redirect";
import { type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

/**
 * Clerk native sign-up screen.
 *
 * Renders the prebuilt native `AuthView` restricted to sign-up flows. After
 * successful authentication, {@link usePostAuthRedirect} navigates to the
 * validated `redirect_url` search param (defaulting to `/(tabs)`).
 *
 * A footer link lets users switch back to the sign-in screen.
 */
export default function SignUpScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const params = useLocalSearchParams<{ redirect_url?: string }>();
  const redirectUrl =
    typeof params.redirect_url === "string" ? params.redirect_url : null;
  usePostAuthRedirect(redirectUrl);

  return (
    <SafeAreaView style={styles.container}>
      <AuthView mode="signUp" />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <Pressable onPress={() => router.push("/(auth)/sign-in")} hitSlop={8}>
          <Text style={styles.footerLink}>Sign in</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 16,
    paddingBottom: 32,
  },
  footerText: {
    fontSize: 14,
    color: c.bone72,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: "600",
    color: c.citron,
  },
});