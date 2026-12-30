import { useTheme } from "@/styles/theme-context";

/**
 * Returns the active color palette for the mobile app.
 *
 * Delegates to the ThemeProvider context so the palette updates reactively
 * when the user toggles between dark and light mode.
 */
export function useAppTheme() {
  const { mode, colors } = useTheme();
  const isDark = mode === "dark";

  return { isDark, colors };
}