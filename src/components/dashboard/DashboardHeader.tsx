import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { Settings } from "lucide-react-native";

import { format, parseISO } from "date-fns";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

type Props = {
  date: string;
  onSettingsPress: () => void;
};

export default function DashboardHeader({ date, onSettingsPress }: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {/* Watercolour illustration */}

      <View style={styles.illustrationContainer}>
        <Image
          source={require("../../../assets/illustrations/talon-header.png")}
          style={styles.illustration}
          resizeMode="contain"
          accessible={false}
        />
      </View>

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
        <Settings size={20} strokeWidth={1.7} color={colors.primary} />
      </Pressable>

      {/* Brand */}

      <View style={styles.brandRow}>
        <View style={[styles.line, { backgroundColor: colors.accent }]} />

        <Text style={[styles.title, { color: colors.primary }]}>Talon</Text>

        <View style={[styles.line, { backgroundColor: colors.accent }]} />
      </View>

      {/* Date */}

      <Text style={[styles.date, { color: colors.textSecondary }]}>
        {format(parseISO(date), "EEEE, d MMMM yyyy").toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    alignItems: "center",
    position: "relative",
    paddingTop: 4,
    paddingBottom: 8,
  },

  illustrationContainer: {
    width: "100%",
    height: 110,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  illustration: {
    width: "100%",
    height: 110,
    maxWidth: 360,
  },

  settingsButton: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    marginTop: -38,
  },

  title: {
    fontFamily: fonts.headingBold,
    fontSize: 46,
    letterSpacing: -1,
    textAlign: "center",
  },

  line: {
    width: 30,
    height: 1,
    opacity: 0.8,
  },

  date: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    letterSpacing: 1.6,
    textAlign: "center",
    marginTop: 4,
  },
});
