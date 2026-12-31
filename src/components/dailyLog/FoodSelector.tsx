import { View, Text, Pressable, StyleSheet } from "react-native";

import { Check, Drumstick } from "lucide-react-native";

import type { FoodType } from "../../types";

import FoodIllustration from "../FoodIllustration";

import { getFoodIllustration } from "../../utils/formatFood";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  foodTypes: FoodType[];
  selectedFoodId: number | null;
  onSelect: (food: FoodType) => void;
  disabled?: boolean;
};

export default function FoodSelector({
  foodTypes,
  selectedFoodId,
  onSelect,
  disabled = false,
}: Props) {
  const { colors } = useTheme();

  const illustratedFoods = foodTypes.filter(
    (food) => getFoodIllustration(food.name) !== null,
  );

  const customFoods = foodTypes.filter(
    (food) => getFoodIllustration(food.name) === null,
  );

  return (
    <View style={styles.container}>
      <Text style={[styles.label, { color: colors.text }]}>Food type</Text>

      {/* Illustrated food options */}

      <View style={styles.foodRow}>
        {illustratedFoods.map((food) => {
          const selected = selectedFoodId === food.id;

          const illustration = getFoodIllustration(food.name);

          return (
            <Pressable
              key={food.id}
              accessibilityRole="radio"
              accessibilityState={{
                checked: selected,
              }}
              disabled={disabled}
              onPress={() => onSelect(food)}
              style={({ pressed }) => [
                styles.foodCard,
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
                <View
                  style={[
                    styles.checkmark,
                    {
                      backgroundColor: colors.primary,
                    },
                  ]}
                >
                  <Check
                    size={12}
                    strokeWidth={2.5}
                    color={colors.primaryForeground}
                  />
                </View>
              )}

              {illustration && (
                <FoodIllustration food={illustration} size={68} />
              )}

              <Text
                style={[
                  styles.foodName,
                  {
                    color: selected ? colors.primary : colors.text,
                  },
                ]}
              >
                {food.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Custom food options */}

      {customFoods.length > 0 && (
        <View style={styles.customFoods}>
          {customFoods.map((food) => {
            const selected = selectedFoodId === food.id;

            return (
              <Pressable
                key={food.id}
                disabled={disabled}
                accessibilityRole="radio"
                accessibilityState={{
                  checked: selected,
                }}
                onPress={() => onSelect(food)}
                style={[
                  styles.customFood,
                  {
                    backgroundColor: selected
                      ? colors.primaryLight
                      : colors.background,

                    borderColor: selected ? colors.primary : colors.border,
                  },
                ]}
              >
                <Drumstick size={17} strokeWidth={1.7} color={colors.primary} />

                <Text style={[styles.customFoodName, { color: colors.text }]}>
                  {food.name}
                </Text>

                {selected && <Check size={16} color={colors.primary} />}
              </Pressable>
            );
          })}
        </View>
      )}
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

  foodRow: {
    flexDirection: "row",
    gap: spacing.xs,
  },

  foodCard: {
    flex: 1,
    minHeight: 125,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xxs,
    borderRadius: radius.md,
    borderWidth: 1.5,
    gap: spacing.xs,
    position: "relative",
  },

  checkmark: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 19,
    height: 19,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },

  foodName: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    textAlign: "center",
    minHeight: 30,
  },

  customFoods: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },

  customFood: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },

  customFoodName: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },
});
