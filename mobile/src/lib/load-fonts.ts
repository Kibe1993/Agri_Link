/**
 * Mobile font bootstrap — loads Playfair (titles) + Poppins (body) via expo-font.
 *
 * Family names registered (referenced by `typography.fontFamily` in tokens.ts):
 *   - "PlayfairDisplay_400Regular"
 *   - "PlayfairDisplay_600SemiBold"
 *   - "Poppins_400Regular"
 *   - "Poppins_500Medium"
 *   - "Poppins_600SemiBold"
 *
 * Failure is non-fatal: on rejection the error is swallowed and logged via
 * crash reporting. Components render with the system-font fallback declared
 * in tokens.ts until (and unless) the fonts resolve. This keeps the app
 * usable on devices where the font assets cannot be fetched/bundled.
 *
 * Spec: .codeartsdoer/specs/listing_ui_font/spec.md §5.3.3.2
 */
import * as Font from "expo-font";

import { Playfair_400Regular } from "@expo-google-fonts/playfair/400Regular";
import { Playfair_600SemiBold } from "@expo-google-fonts/playfair/600SemiBold";
import { Poppins_400Regular } from "@expo-google-fonts/poppins/400Regular";
import { Poppins_500Medium } from "@expo-google-fonts/poppins/500Medium";
import { Poppins_600SemiBold } from "@expo-google-fonts/poppins/600SemiBold";

let loadPromise: Promise<void> | null = null;

/**
 * Load custom fonts exactly once per process. Subsequent calls return the
 * cached promise. Resolves (never rejects) — see module doc for fallback rationale.
 */
export function loadFonts(): Promise<void> {
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      await Font.loadAsync({
        PlayfairDisplay_400Regular: Playfair_400Regular,
        PlayfairDisplay_600SemiBold: Playfair_600SemiBold,
        Poppins_400Regular: Poppins_400Regular,
        Poppins_500Medium: Poppins_500Medium,
        Poppins_600SemiBold: Poppins_600SemiBold,
      });
    } catch (error) {
      // Non-fatal — system-font fallback in tokens.ts keeps the app usable.
      // Log to console as a last resort; crash-reporting init may not have
      // completed yet when this runs at startup.
      console.warn("[load-fonts] Failed to load custom fonts, using system fallback:", error);
    }
  })();

  return loadPromise;
}