import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { darkColors, lightColors, type ColorTokens } from "./tokens";

type ThemeMode = "dark" | "light";
export type { ColorTokens };

type ThemeContextValue = {
  mode: ThemeMode;
  colors: ColorTokens;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  mode: "dark",
  colors: darkColors,
  toggleTheme: () => {},
  setTheme: () => {},
});

const STORAGE_KEY = "agrilink-theme-mode";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>("dark");

  // Load saved preference on mount
  useEffect(() => {
    void AsyncStorage.getItem(STORAGE_KEY).then((saved: string | null) => {
      if (saved === "light" || saved === "dark") {
        setMode(saved);
      }
    });
  }, []);

  const setTheme = (newMode: ThemeMode) => {
    setMode(newMode);
    void AsyncStorage.setItem(STORAGE_KEY, newMode).catch(() => {});
  };

  const toggleTheme = () => {
    setTheme(mode === "dark" ? "light" : "dark");
  };

  const colors = (mode === "light" ? lightColors : darkColors) as ColorTokens;

  return (
    <ThemeContext.Provider value={{ mode, colors, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
/** Convenience hook — returns just the active color tokens. */
export function useColors(): ColorTokens {
  return useContext(ThemeContext).colors;
}