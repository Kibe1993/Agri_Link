import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AuthView } from "@clerk/expo/native-components";
import { usePostAuthRedirect } from "@/lib/clerk/use-post-auth-redirect";
import { colors } from "@/styles/tokens";

/**
 * Clerk native sign-up screen.
 *
 * Renders the prebuilt native `AuthView` restricted to sign-up flows. After
 * successful authentication, {@link usePostAuthRedirect} navigates to `/(tabs)`
 * (no redirect param — account creation lands on the home tab).
 */
export default function SignUpScreen() {
  usePostAuthRedirect();

  return (
    <SafeAreaView style={styles.container}>
      <AuthView mode="signUp" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ivory },
});