import { View, Text, StyleSheet } from "react-native";

import type { LucideIcon } from "lucide-react-native";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

export type StatusVariant =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "primary";

type Props = {
  label: string;
  variant?: StatusVariant;
  icon?: LucideIcon;
};

export default function StatusBadge({
  label,
  variant = "neutral",
  icon: Icon,
}: Props) {
  const { colors } = useTheme();

  const variants = {
    success: {
      background: colors.successLight,
      foreground: colors.success,
    },

    warning: {
      background: colors.warningLight,
      foreground: colors.warning,
    },

    danger: {
      background: colors.dangerLight,
      foreground: colors.danger,
    },

    neutral: {
      background: colors.surfaceSecondary,
      foreground: colors.textSecondary,
    },

    primary: {
      background: colors.primaryLight,
      foreground: colors.primary,
    },
  };

  const selected = variants[variant];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: selected.background,
        },
      ]}
    >
      {Icon && <Icon size={14} strokeWidth={1.8} color={selected.foreground} />}

      <Text style={[styles.label, { color: selected.foreground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.full,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    flexShrink: 1,
  },
});
