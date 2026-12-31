import { View, Text, Image, Pressable, StyleSheet } from "react-native";

import { Feather, Check } from "lucide-react-native";

import type { Bird } from "../../types";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  birds: Bird[];
  selectedBirdId: number | null;
  onSelect: (birdId: number) => void;
  disabled?: boolean;
};

export default function BirdSelector({
  birds,
  selectedBirdId,
  onSelect,
  disabled = false,
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.container}>
      {birds.map((bird) => {
        const selected = selectedBirdId === bird.id;

        return (
          <Pressable
            key={bird.id}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{
              checked: selected,
            }}
            onPress={() => onSelect(bird.id)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: selected ? colors.primary : colors.surface,

                borderColor: selected ? colors.primary : colors.border,

                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.photoContainer,
                {
                  backgroundColor: colors.primaryLight,
                },
              ]}
            >
              {bird.photoUri ? (
                <Image
                  source={{ uri: bird.photoUri }}
                  style={styles.photo}
                  resizeMode="cover"
                />
              ) : (
                <Feather size={22} strokeWidth={1.6} color={colors.primary} />
              )}
            </View>

            <Text
              numberOfLines={1}
              style={[
                styles.name,
                {
                  color: selected ? colors.primaryForeground : colors.text,
                },
              ]}
            >
              {bird.name}
            </Text>

            {selected && (
              <Check
                size={17}
                strokeWidth={2}
                color={colors.primaryForeground}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  card: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    minHeight: 70,
  },

  photoContainer: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },

  photo: {
    width: "100%",
    height: "100%",
  },

  name: {
    flexShrink: 1,
    fontFamily: fonts.heading,
    fontSize: fontSizes.lg,
  },
});
