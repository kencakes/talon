import { View, Text, Pressable, StyleSheet } from "react-native";

import type { FoodUnit } from "../../types";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  value: FoodUnit;
  onChange: (unit: FoodUnit) => void;
  disabled?: boolean;
};

const options: {
  label: string;
  value: FoodUnit;
}[] = [
  {
    label: "Grams",
    value: "grams",
  },
  {
    label: "Pieces",
    value: "pieces",
  },
];

export default function FoodUnitSelector({
  value,
  onChange,
  disabled = false,
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>Measurement</Text>

      <View
        style={[
          styles.selector,
          {
            backgroundColor: colors.surfaceSecondary,
          },
        ]}
      >
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{
                checked: selected,
              }}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              style={[
                styles.option,
                {
                  backgroundColor: selected ? colors.primary : "transparent",
                },
              ]}
            >
              <Text
                style={[
                  styles.optionText,
                  {
                    color: selected
                      ? colors.primaryForeground
                      : colors.textSecondary,
                  },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  selector: {
    flexDirection: "row",
    padding: 4,
    borderRadius: radius.md,
  },

  option: {
    flex: 1,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
  },

  optionText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },
});
