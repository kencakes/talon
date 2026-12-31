import { createContext, useEffect, useState, ReactNode } from "react";

import { useColorScheme } from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";

import { lightColors, darkColors, ThemeColors } from "../theme/colors";

export type ThemeMode = "light" | "dark" | "system";

type ThemeContextType = {
  colors: ThemeColors;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
};

export const ThemeContext = createContext<ThemeContextType | undefined>(
  undefined,
);

const STORAGE_KEY = "talon-theme";

type Props = {
  children: ReactNode;
};

export function ThemeProvider({ children }: Props) {
  const systemTheme = useColorScheme();

  const [themeMode, setMode] = useState<ThemeMode>("system");

  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    async function loadTheme() {
      try {
        const savedTheme = await AsyncStorage.getItem(STORAGE_KEY);

        if (
          savedTheme === "light" ||
          savedTheme === "dark" ||
          savedTheme === "system"
        ) {
          setMode(savedTheme);
        }
      } catch (error) {
        console.warn("Could not load theme:", error);
      } finally {
        setIsReady(true);
      }
    }

    loadTheme();
  }, []);

  const setThemeMode = (mode: ThemeMode) => {
    setMode(mode);

    AsyncStorage.setItem(STORAGE_KEY, mode).catch((error) => {
      console.warn("Could not save theme:", error);
    });
  };

  const isDark =
    themeMode === "system" ? systemTheme === "dark" : themeMode === "dark";

  const colors = isDark ? darkColors : lightColors;

  if (!isReady) {
    return null;
  }

  return (
    <ThemeContext.Provider
      value={{
        colors,
        isDark,
        themeMode,
        setThemeMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
