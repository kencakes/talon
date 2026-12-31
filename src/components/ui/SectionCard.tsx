import type { ReactNode } from "react";

import { View, Text, StyleSheet } from "react-native";

import type { LucideIcon } from "lucide-react-native";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
};

export default function SectionCard({
  title,
  icon: Icon,
  children,
  action,
}: Props) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={styles.header}>
        {Icon && (
          <View
            style={[
              styles.iconContainer,
              {
                backgroundColor: colors.primaryLight,
              },
            ]}
          >
            <Icon size={19} strokeWidth={1.7} color={colors.primary} />
          </View>
        )}

        <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

        {action}
      </View>

      <View>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: fontSizes.xl,
  },
});
