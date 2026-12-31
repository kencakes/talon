import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
} from "react-native";

import { useNavigation } from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import type { RootStackParamList } from "../navigation/types";

import Screen from "../components/ui/Screen";

import BirdCard from "../components/birds/BirdCard";

import { useTheme } from "../hooks/useTheme";
import { useBirds } from "../hooks/useBirds";

import { fonts, fontSizes } from "../theme/typography";

import { spacing } from "../theme/spacing";

export default function BirdsScreen() {
  const { colors } = useTheme();

  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { birds, loading, error, refresh } = useBirds();

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>My birds</Text>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Profiles, flying weights and health records.
      </Text>

      {loading && (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      )}

      {!loading && error && (
        <View style={styles.messageContainer}>
          <Text style={[styles.message, { color: colors.danger }]}>
            {error}
          </Text>

          <Pressable onPress={refresh}>
            <Text style={[styles.retry, { color: colors.primary }]}>
              Try again
            </Text>
          </Pressable>
        </View>
      )}

      {!loading && !error && (
        <View style={styles.birdList}>
          {birds.map((bird) => (
            <BirdCard
              key={bird.id}
              bird={bird}
              onPress={() =>
                navigation.navigate("BirdProfile", {
                  birdId: bird.id,
                })
              }
            />
          ))}

          {birds.length === 0 && (
            <Text style={[styles.message, { color: colors.textSecondary }]}>
              No birds added yet.
            </Text>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxxl,
  },

  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    marginTop: spacing.xs,
    lineHeight: 22,
  },

  birdList: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },

  loader: {
    marginTop: spacing.xxxl,
  },

  messageContainer: {
    alignItems: "center",
    marginTop: spacing.xxxl,
    gap: spacing.md,
  },

  message: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    textAlign: "center",
  },

  retry: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.md,
  },
});
