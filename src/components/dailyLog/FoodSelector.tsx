import { providedOptions } from '../../utils/providedFoods';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Check, Drumstick } from 'lucide-react-native';
import type { FoodType } from '../../types';
import FoodIllustration from '../FoodIllustration';
import { getFoodIllustration } from '../../utils/formatFood';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';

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
  return (
    <View style={{ gap: 12 }}>
      <Text
        style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.text }}
      >
        Food type
      </Text>
      <View style={s.grid}>
        {providedOptions(foodTypes).map((food) => {
          const art = getFoodIllustration(food.name);
          const active = selectedFoodId === food.id;
          return (
            <Pressable
              key={food.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: active, disabled }}
              disabled={disabled}
              onPress={() => onSelect(food)}
              style={({ pressed }) => [
                s.tile,
                {
                  backgroundColor: active
                    ? colors.primaryLight
                    : colors.background,
                  borderColor: active ? colors.primary : colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              {active && (
                <Check size={15} color={colors.primary} style={s.check} />
              )}
              {art ? (
                <FoodIllustration food={art} size={56} />
              ) : (
                <Drumstick color={colors.primary} size={28} />
              )}
              <Text
                style={[
                  s.label,
                  { color: active ? colors.primary : colors.text },
                ]}
              >
                {food.name}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 6,
    rowGap: 10,
  },
  tile: {
    width: '31%',
    minHeight: 108,
    borderWidth: 1.5,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    paddingBottom: 8,
    gap: 6,
    overflow: 'hidden',
  },
  label: { fontFamily: fonts.medium, fontSize: 12, textAlign: 'center' },
  check: { position: 'absolute', right: 5, top: 4 },
});
