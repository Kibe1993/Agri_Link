import { useAuth, useUser } from "@clerk/expo";
import { router } from "expo-router";
import { Alert } from "react-native";

export function useLogout() {
  const { signOut } = useAuth();

  async function logout(confirm = true): Promise<void> {
    if (confirm) {
      const shouldLogout = await new Promise<boolean>((resolve) => {
        Alert.alert(
          "Sign Out",
          "Are you sure you want to sign out?",
          [
            { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
            { text: "Sign Out", style: "destructive", onPress: () => resolve(true) },
          ],
        );
      });
      if (!shouldLogout) return;
    }

    try {
      await signOut();
      router.replace("/(auth)/sign-in");
    } catch (error) {
      console.error("[logout] Failed:", error);
    }
  }

  return { logout };
}