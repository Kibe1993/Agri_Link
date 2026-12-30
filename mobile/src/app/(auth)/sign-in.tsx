import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams } from "expo-router";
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
 */
export default function SignInScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const params = useLocalSearchParams<{ redirect_url?: string }>();
  const redirectUrl =
    typeof params.redirect_url === "string" ? params.redirect_url : null;
  usePostAuthRedirect(redirectUrl);

  return (
    <SafeAreaView style={styles.container}>
      <AuthView mode="signIn" />
    </SafeAreaView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
});