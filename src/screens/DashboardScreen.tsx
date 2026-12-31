import { View, Text, StyleSheet, Pressable } from "react-native";

import { Settings, Feather } from "lucide-react-native";

import { format } from "date-fns";

import { useNavigation } from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import type { RootStackParamList } from "../navigation/types";

import Screen from "../components/ui/Screen";

import { useTheme } from "../hooks/useTheme";

import { fonts, fontSizes } from "../theme/typography";
import { spacing, radius } from "../theme/spacing";

export default function DashboardScreen() {
  const { colors } = useTheme();

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Feather size={32} strokeWidth={1.6} color={colors.primary} />

          <Text style={[styles.title, { color: colors.primary }]}>Talon</Text>
        </View>

        <Pressable
          accessibilityLabel="Open settings"
          accessibilityRole="button"
          onPress={() => navigation.navigate("Settings")}
          style={[
            styles.settingsButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Settings size={22} strokeWidth={1.7} color={colors.text} />
        </Pressable>
      </View>

      <Text style={[styles.date, { color: colors.textSecondary }]}>
        {format(new Date(), "EEEE, d MMMM yyyy")}
      </Text>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        My birds
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.display,
  },

  settingsButton: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  date: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    marginTop: spacing.xs,
  },

  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
    marginTop: spacing.xxl,
  },
});
