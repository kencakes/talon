import { View, Text, StyleSheet } from "react-native";

import { Drumstick, Target } from "lucide-react-native";

import type { FeedingSummary } from "../../services/feedingService";

import { formatFoodTotal } from "../../utils/formatFood";

import { formatWeight } from "../../utils/formatWeight";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  summary: FeedingSummary;
};

export default function FeedingSummaryCard({ summary }: Props) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.primaryLight,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.primary }]}>
        TOTAL DAILY CONSUMPTION
      </Text>

      <Text style={[styles.total, { color: colors.primary }]}>
        {formatFoodTotal(summary)}
      </Text>

      <View style={[styles.divider, { backgroundColor: colors.primary }]} />

      <View style={styles.breakdown}>
        {/* Provided food */}

        <View style={styles.metric}>
          <View style={styles.metricHeader}>
            <Drumstick size={16} strokeWidth={1.7} color={colors.primary} />

            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Provided
            </Text>
          </View>

          <Text style={[styles.metricValue, { color: colors.primary }]}>
            {formatWeight(summary.providedGrams)}
          </Text>
        </View>

        {/* Caught food */}

        <View style={styles.metric}>
          <View style={styles.metricHeader}>
            <Target size={16} strokeWidth={1.7} color={colors.primary} />

            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>
              Caught
            </Text>
          </View>

          <Text style={[styles.metricValue, { color: colors.primary }]}>
            {formatWeight(summary.caughtGrams)}
          </Text>
        </View>
      </View>

      {summary.unweighedPieces > 0 && (
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          {summary.unweighedPieces}{" "}
          {summary.unweighedPieces === 1 ? "piece has" : "pieces have"} no
          recorded weight.
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.lg,
    padding: spacing.lg,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    letterSpacing: 1.2,
  },

  total: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxxl,
    marginTop: spacing.xs,
  },

  divider: {
    height: 1,
    opacity: 0.15,
    marginVertical: spacing.md,
  },

  breakdown: {
    flexDirection: "row",
    gap: spacing.md,
  },

  metric: {
    flex: 1,
    gap: spacing.xs,
  },

  metricHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  metricLabel: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  metricValue: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.lg,
  },

  note: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.xs,
    lineHeight: 18,
    marginTop: spacing.md,
  },
});
