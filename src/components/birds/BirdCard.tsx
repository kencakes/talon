import { View, Text, Image, StyleSheet, Pressable } from "react-native";

import { Feather, ChevronRight } from "lucide-react-native";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

import type { Bird } from "../../types";

type Props = {
  bird: Bird;
  onPress?: () => void;
};

export default function BirdCard({ bird, onPress }: Props) {
  const { colors } = useTheme();

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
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
          <Feather size={32} strokeWidth={1.5} color={colors.primary} />
        )}
      </View>

      <View style={styles.details}>
        <Text style={[styles.name, { color: colors.primary }]}>
          {bird.name}
        </Text>

        <Text style={[styles.species, { color: colors.text }]}>
          {bird.species}
        </Text>

        <Text style={[styles.scientificName, { color: colors.textSecondary }]}>
          {bird.scientificName}
        </Text>
      </View>

      {onPress && (
        <ChevronRight
          size={20}
          strokeWidth={1.7}
          color={colors.textSecondary}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    gap: spacing.md,
  },

  photoContainer: {
    width: 82,
    height: 82,
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },

  photo: {
    width: "100%",
    height: "100%",
  },

  details: {
    flex: 1,
  },

  name: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
    marginBottom: spacing.xxs,
  },

  species: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  scientificName: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.xs,
    fontStyle: "italic",
    marginTop: spacing.xxs,
  },
});
