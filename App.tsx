import { View, Text, Pressable, StyleSheet } from "react-native";

import { StatusBar } from "expo-status-bar";

import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import { Feather, Moon, Sun } from "lucide-react-native";

import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";

import {
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from "@expo-google-fonts/fraunces";

import { ThemeProvider } from "./src/context/ThemeContext";
import { useTheme } from "./src/hooks/useTheme";

import { fonts, fontSizes } from "./src/theme/typography";
import { spacing, radius } from "./src/theme/spacing";

function ThemePreview() {
  const { colors, isDark, setThemeMode, themeMode } = useTheme();

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      <View style={styles.content}>
        <Feather size={52} color={colors.primary} strokeWidth={1.4} />

        <Text style={[styles.title, { color: colors.primary }]}>Talon</Text>

        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          FALCONRY JOURNAL
        </Text>

        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.heading, { color: colors.text }]}>
            Jef & Marcel
          </Text>

          <Text style={[styles.description, { color: colors.textSecondary }]}>
            Harris's hawks
          </Text>
        </View>

        <Pressable
          onPress={() => setThemeMode(isDark ? "light" : "dark")}
          style={[styles.button, { backgroundColor: colors.primary }]}
        >
          {isDark ? (
            <Sun size={20} color={colors.primaryForeground} />
          ) : (
            <Moon size={20} color={colors.primaryForeground} />
          )}

          <Text
            style={[styles.buttonText, { color: colors.primaryForeground }]}
          >
            {isDark ? "Light mode" : "Dark mode"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setThemeMode("system")}
          style={styles.systemButton}
        >
          <Text
            style={{
              color: colors.textSecondary,
              fontFamily: fonts.medium,
            }}
          >
            {themeMode === "system"
              ? "Following system theme"
              : "Use system theme"}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
  });

  if (fontError) {
    throw fontError;
  }

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ThemePreview />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  content: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.xl,
  },

  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.brand,
    marginTop: spacing.sm,
  },

  subtitle: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    letterSpacing: 4,
    marginTop: spacing.xs,
  },

  card: {
    width: "100%",
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    alignItems: "center",
    marginTop: spacing.xxxl,
  },

  heading: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  description: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    marginTop: spacing.xxs,
  },

  button: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.xl,
  },

  buttonText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },

  systemButton: {
    padding: spacing.md,
  },
});
