import { View, Text, StyleSheet } from "react-native";

import {
  Scale,
  Target,
  ClipboardCheck,
  type LucideIcon,
} from "lucide-react-native";

import type { DashboardSummary } from "../../types/dashboard";

import { useTheme } from "../../hooks/useTheme";

import { fonts, fontSizes } from "../../theme/typography";

import { spacing, radius } from "../../theme/spacing";

type Props = {
  summary: DashboardSummary;
};

type Metric = {
  label: string;
  value: string;
  icon: LucideIcon;
};

export default function TodaySummary({ summary }: Props) {
  const { colors } = useTheme();

  const metrics: Metric[] = [
    {
      label: "Weighed",
      value: `${summary.birdsWeighed}/${summary.totalBirds}`,
      icon: Scale,
    },
    {
      label: "Kills",
      value: String(summary.totalKills),
      icon: Target,
    },
    {
      label: "Logs complete",
      value: `${summary.completedLogs}/${summary.totalBirds}`,
      icon: ClipboardCheck,
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>
        Today's overview
      </Text>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {metrics.map((metric, index) => {
          const Icon = metric.icon;

          return (
            <View
              key={metric.label}
              style={[
                styles.metric,
                {
                  borderRightColor: colors.divider,

                  borderRightWidth: index === metrics.length - 1 ? 0 : 1,
                },
              ]}
            >
              <Icon size={22} strokeWidth={1.6} color={colors.primary} />

              <Text style={[styles.value, { color: colors.primary }]}>
                {metric.value}
              </Text>

              <Text
                style={[
                  styles.label,
                  {
                    color: colors.textSecondary,
                  },
                ]}
              >
                {metric.label}
              </Text>
            </View>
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

  title: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  card: {
    flexDirection: "row",
    alignItems: "stretch",
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: spacing.lg,
  },

  metric: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.xxs,
  },

  value: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  label: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
    textAlign: "center",
  },
});
