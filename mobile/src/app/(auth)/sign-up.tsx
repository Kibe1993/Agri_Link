import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthView } from "@clerk/expo/native-components";
import { usePostAuthRedirect } from "@/lib/clerk/use-post-auth-redirect";
import { type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";

/**
 * Clerk native sign-up screen.
 *
 * Renders the prebuilt native `AuthView` restricted to sign-up flows. After
 * successful authentication, {@link usePostAuthRedirect} navigates to `/(tabs)`
 * (no redirect param — account creation lands on the home tab).
 */
export default function SignUpScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  usePostAuthRedirect();

  return (
    <SafeAreaView style={styles.container}>
      <AuthView mode="signUp" />
    </SafeAreaView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
});