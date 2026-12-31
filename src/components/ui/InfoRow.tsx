import { View, Text, StyleSheet } from "react-native";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing } from "../../theme/spacing";

type Props = {
  label: string;
  value?: string | number | null;
  last?: boolean;
};

export default function InfoRow({ label, value, last = false }: Props) {
  const { colors } = useTheme();

  const isEmpty = value === null || value === undefined || value === "";

  return (
    <View
      style={[
        styles.row,
        {
          borderBottomColor: colors.divider,
          borderBottomWidth: last ? 0 : 1,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
      </Text>

      <Text
        selectable
        style={[
          styles.value,
          {
            color: isEmpty ? colors.textMuted : colors.text,
          },
        ]}
      >
        {isEmpty ? "Not recorded" : value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },

  label: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
  },

  value: {
    flex: 1.4,
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
    textAlign: "right",
  },
});
