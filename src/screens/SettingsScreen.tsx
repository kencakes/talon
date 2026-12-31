import { Text, View, Pressable, StyleSheet } from "react-native";

import { Moon, Sun, Smartphone, Check } from "lucide-react-native";

import Screen from "../components/ui/Screen";

import { useTheme } from "../hooks/useTheme";

import type { ThemeMode } from "../context/ThemeContext";

import { fonts, fontSizes } from "../theme/typography";
import { spacing, radius } from "../theme/spacing";

const themeOptions = [
  {
    label: "Light",
    value: "light",
    icon: Sun,
  },
  {
    label: "Dark",
    value: "dark",
    icon: Moon,
  },
  {
    label: "System default",
    value: "system",
    icon: Smartphone,
  },
] as const;

export default function SettingsScreen() {
  const { colors, themeMode, setThemeMode } = useTheme();

  return (
    <Screen>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        Appearance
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
        {themeOptions.map((option, index) => {
          const Icon = option.icon;
          const selected = themeMode === option.value;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setThemeMode(option.value as ThemeMode)}
              style={[
                styles.option,
                {
                  borderBottomColor: colors.divider,
                  borderBottomWidth: index === themeOptions.length - 1 ? 0 : 1,
                },
              ]}
            >
              <Icon
                size={21}
                color={selected ? colors.primary : colors.textSecondary}
              />

              <Text
                style={[
                  styles.label,
                  {
                    color: selected ? colors.primary : colors.text,
                  },
                ]}
              >
                {option.label}
              </Text>

              {selected && <Check size={21} color={colors.primary} />}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
    marginBottom: spacing.md,
  },

  card: {
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: "hidden",
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },

  label: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: fontSizes.md,
  },
});
