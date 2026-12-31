import { View, Text, StyleSheet, Pressable } from "react-native";

import { Feather, Settings } from "lucide-react-native";

import { format, parseISO } from "date-fns";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  date: string;
  onSettingsPress: () => void;
};

export default function DashboardHeader({ date, onSettingsPress }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {/* Settings */}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        onPress={onSettingsPress}
        hitSlop={8}
        style={({ pressed }) => [
          styles.settingsButton,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            opacity: pressed ? 0.7 : 1,
          },
        ]}
      >
        <Settings size={21} strokeWidth={1.7} color={colors.primary} />
      </Pressable>

      {/* Brand icon */}

      <Feather size={40} strokeWidth={1.3} color={colors.primary} />

      {/* Talon logo */}

      <View style={styles.brandRow}>
        <View
          style={[styles.decorativeLine, { backgroundColor: colors.accent }]}
        />

        <Text style={[styles.brand, { color: colors.primary }]}>Talon</Text>

        <View
          style={[styles.decorativeLine, { backgroundColor: colors.accent }]}
        />
      </View>

      {/* Current date */}

      <Text style={[styles.date, { color: colors.textSecondary }]}>
        {format(parseISO(date), "EEEE, d MMMM yyyy").toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },

  settingsButton: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 43,
    height: 43,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },

  decorativeLine: {
    width: 32,
    height: 1,
    opacity: 0.7,
  },

  brand: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.brand,
    letterSpacing: -1,
  },

  date: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    letterSpacing: 1.8,
    textAlign: "center",
    marginTop: spacing.xs,
  },
});
