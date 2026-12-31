import { View, Text, Pressable, StyleSheet } from "react-native";

import { Check } from "lucide-react-native";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

export type ChoiceOption<T extends string> = {
  label: string;
  value: T;
};

type Props<T extends string> = {
  label: string;
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T | null) => void;
  disabled?: boolean;
};

export default function ChoiceSelector<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = false,
}: Props<T>) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>

      <View style={styles.options}>
        {options.map((option) => {
          const selected = option.value === value;

          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityState={{
                selected,
                disabled,
              }}
              disabled={disabled}
              onPress={() => onChange(selected ? null : option.value)}
              style={({ pressed }) => [
                styles.option,
                {
                  backgroundColor: selected
                    ? colors.primaryLight
                    : colors.background,

                  borderColor: selected ? colors.primary : colors.border,

                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              {selected && (
                <Check size={15} strokeWidth={2} color={colors.primary} />
              )}

              <Text
                style={[
                  styles.optionText,
                  {
                    color: selected ? colors.primary : colors.textSecondary,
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
    gap: spacing.sm,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  options: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },

  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xxs,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },

  optionText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },
});
