import { useColorScheme } from "react-native";
import { colors, darkColors } from "@/styles/tokens";

/**
 * Returns the appropriate color palette based on the device's system preference.
 *
 * Uses React Native's built-in useColorScheme hook which respects the OS
 * dark/light setting. Combined with `userInterfaceStyle: "automatic"` in
 * app.json, this allows the app to adapt to the system theme.
 *
 * To support a user override (in-app toggle that persists), extend this hook
 * to read a stored preference from AsyncStorage and fall back to system.
 */
export function useAppTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const palette = isDark ? darkColors : colors;

  return { isDark, colors: palette };
}