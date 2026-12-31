import { StyleSheet, View, Text, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AuthView } from "@clerk/expo/native-components";
import { usePostAuthRedirect } from "@/lib/clerk/use-post-auth-redirect";
import { type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

/**
 * Clerk native sign-in screen.
 *
 * Renders the prebuilt native `AuthView` (powered by clerk-ios / clerk-android
 * via `@clerk/expo-native-components`). After successful authentication,
 * {@link usePostAuthRedirect} navigates to the validated `redirect_url` search
 * param (defaulting to `/(tabs)`; invalid values fall back to `/(tabs)`).
 *
 * A footer link lets users switch to the sign-up screen, preserving the
 * `redirect_url` param so the post-auth destination is maintained.
 */
export default function SignInScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const router = useRouter();
  const params = useLocalSearchParams<{ redirect_url?: string }>();
  const redirectUrl =
    typeof params.redirect_url === "string" ? params.redirect_url : null;
  usePostAuthRedirect(redirectUrl);

  return (
    <SafeAreaView style={styles.container}>
      <AuthView mode="signIn" />
      <View style={styles.footer}>
        <Text style={styles.footerText}>Don't have an account?</Text>
        <Pressable
          onPress={() =>
            router.push(
              redirectUrl
                ? { pathname: "/(auth)/sign-up", params: { redirect_url: redirectUrl } }
                : "/(auth)/sign-up",
            )
          }
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Sign up</Text>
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