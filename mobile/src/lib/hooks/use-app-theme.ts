import { colors, darkColors } from "@/styles/tokens";

/**
 * Returns the active color palette for the mobile app.
 *
 * The mobile app uses the dark (blueprint-inspired) palette by default.
 * The light palette is available for future user-toggle support but is
 * not currently exposed in the UI.
 *
 * To support a user override (in-app toggle that persists), extend this hook
 * to read a stored preference from AsyncStorage and fall back to dark.
 */
export function useAppTheme() {
  // Dark theme is the app default — ink background with citron accents.
  const isDark = true;
  const palette = isDark ? darkColors : colors;

  return { isDark, colors: palette };
}