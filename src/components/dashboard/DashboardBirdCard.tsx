import { View, Text, Image, Pressable, StyleSheet } from "react-native";

import {
  Feather,
  Clock,
  Target,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BookOpen,
} from "lucide-react-native";

import type { DashboardBird } from "../../types/dashboard";

import StatusBadge from "../ui/StatusBadge";

import { useTheme } from "../../hooks/useTheme";

import { formatWeight, formatWeightDifference } from "../../utils/formatWeight";

import { getDailyLogStatusLabel } from "../../utils/dailyLogStatus";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  entry: DashboardBird;
  onProfilePress: () => void;
  onLogPress: () => void;
};

export default function DashboardBirdCard({
  entry,
  onProfilePress,
  onLogPress,
}: Props) {
  const { colors } = useTheme();

  const {
    bird,
    todayWeight,
    weightDifference,
    weighingTime,
    todayKills,
    logStatus,
  } = entry;

  const statusVariant =
    logStatus === "complete"
      ? "success"
      : logStatus === "incomplete"
        ? "warning"
        : "neutral";

  const DifferenceIcon =
    weightDifference === null || weightDifference === 0
      ? Minus
      : weightDifference > 0
        ? ArrowUpRight
        : ArrowDownRight;

  const LogIcon = logStatus === "missing" ? Plus : BookOpen;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
      ]}
    >
      {/* Main profile area */}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${bird.name}'s profile`}
        onPress={onProfilePress}
        style={({ pressed }) => [
          styles.mainContent,
          {
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        {/* Information */}

        <View style={styles.details}>
          <Text style={[styles.name, { color: colors.primary }]}>
            {bird.name}
          </Text>

          <Text style={[styles.species, { color: colors.textSecondary }]}>
            {bird.species}
          </Text>

          <View
            style={[
              styles.accentLine,
              {
                backgroundColor: colors.accent,
              },
            ]}
          />

          {/* Weight */}

          <Text style={[styles.weight, { color: colors.text }]}>
            {formatWeight(todayWeight)}
          </Text>

          {/* Weight difference */}

          {weightDifference !== null ? (
            <View style={styles.differenceRow}>
              <DifferenceIcon
                size={15}
                strokeWidth={1.8}
                color={colors.accent}
              />

              <Text style={[styles.difference, { color: colors.accent }]}>
                {formatWeightDifference(weightDifference)}
              </Text>

              <Text
                style={[
                  styles.comparison,
                  {
                    color: colors.textSecondary,
                  },
                ]}
              >
                vs yesterday
              </Text>
            </View>
          ) : (
            <Text style={[styles.emptyWeight, { color: colors.textSecondary }]}>
              {todayWeight === null
                ? "Not weighed yet"
                : "No previous comparison"}
            </Text>
          )}

          {/* Time and kills */}

          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Clock size={15} strokeWidth={1.7} color={colors.textSecondary} />

              <Text
                style={[styles.metricText, { color: colors.textSecondary }]}
              >
                {weighingTime ?? "—"}
              </Text>
            </View>

            <View style={styles.metric}>
              <Target
                size={15}
                strokeWidth={1.7}
                color={colors.textSecondary}
              />

              <Text
                style={[styles.metricText, { color: colors.textSecondary }]}
              >
                {todayKills} {todayKills === 1 ? "kill" : "kills"}
              </Text>
            </View>
          </View>
        </View>

        {/* Bird photograph */}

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
            <Feather size={46} strokeWidth={1.2} color={colors.primary} />
          )}
        </View>
      </Pressable>

      {/* Card footer */}

      <View style={[styles.footer, { borderTopColor: colors.divider }]}>
        <StatusBadge
          label={getDailyLogStatusLabel(logStatus)}
          variant={statusVariant}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${bird.name}'s daily log`}
          onPress={onLogPress}
          hitSlop={8}
          style={({ pressed }) => [
            styles.logButton,
            {
              backgroundColor: colors.primaryLight,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <LogIcon size={16} strokeWidth={1.8} color={colors.primary} />

          <Text style={[styles.logText, { color: colors.primary }]}>
            {logStatus === "missing" ? "Add log" : "View log"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    overflow: "hidden",
  },

  mainContent: {
    flexDirection: "row",
    alignItems: "stretch",
    padding: spacing.md,
    gap: spacing.sm,
  },

  details: {
    flex: 1,
    justifyContent: "center",
  },

  name: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxxl,
    letterSpacing: -0.5,
  },

  species: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    marginTop: 2,
    fontStyle: "italic",
  },

  accentLine: {
    width: 28,
    height: 1.5,
    borderRadius: 2,
    marginVertical: spacing.sm,
  },

  weight: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.xxl,
    letterSpacing: -0.5,
  },

  differenceRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 3,
    marginTop: spacing.xxs,
  },

  difference: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.xs,
  },

  comparison: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.xs,
  },

  emptyWeight: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.xs,
    marginTop: spacing.xxs,
  },

  metrics: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md,
  },

  metric: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xxs,
  },

  metricText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
  },

  photoContainer: {
    width: "39%",
    minHeight: 150,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  photo: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },

  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },

  logButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
  },

  logText: {
    fontFamily: fonts.semiBold,
    fontSize: fontSizes.sm,
  },
});
