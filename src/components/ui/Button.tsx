import { Pressable, Text, StyleSheet, ActivityIndicator } from "react-native";

import type { LucideIcon } from "lucide-react-native";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  title: string;
  onPress: () => void;
  icon?: LucideIcon;
  variant?: "primary" | "secondary" | "danger";
  loading?: boolean;
  disabled?: boolean;
};

export default function Button({
  title,
  onPress,
  icon: Icon,
  variant = "primary",
  loading = false,
  disabled = false,
}: Props) {
  const { colors } = useTheme();

  const backgroundColor =
    variant === "primary"
      ? colors.primary
      : variant === "danger"
        ? colors.dangerLight
        : colors.surfaceSecondary;

  const textColor =
    variant === "primary"
      ? colors.primaryForeground
      : variant === "danger"
        ? colors.danger
        : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{
        disabled: disabled || loading,
      }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor,
          opacity: disabled || loading ? 0.5 : pressed ? 0.8 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {Icon && <Icon size={20} strokeWidth={1.8} color={textColor} />}

          <Text style={[styles.title, { color: textColor }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.md,
  },

  title: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },
});
