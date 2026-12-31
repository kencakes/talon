import { View, Text, StyleSheet, ActivityIndicator } from "react-native";

import type { CompositeScreenProps } from "@react-navigation/native";

import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { BookOpen, Feather } from "lucide-react-native";

import type {
  RootStackParamList,
  BottomTabParamList,
} from "../navigation/types";

import type { DashboardReminder } from "../types/dashboard";

import Screen from "../components/ui/Screen";
import Button from "../components/ui/Button";

import DashboardHeader from "../components/dashboard/DashboardHeader";

import DashboardBirdCard from "../components/dashboard/DashboardBirdCard";

import TodaySummary from "../components/dashboard/TodaySummary";

import DashboardReminders from "../components/dashboard/DashboardReminders";

import { useTheme } from "../hooks/useTheme";

import { useDashboard } from "../hooks/useDashboard";

import { getTodayDate } from "../utils/dateTime";

import { fonts, fontSizes } from "../theme/typography";

import { spacing, radius } from "../theme/spacing";

type Props = CompositeScreenProps<
  BottomTabScreenProps<BottomTabParamList, "Home">,
  NativeStackScreenProps<RootStackParamList, "MainTabs">
>;

export default function DashboardScreen({ navigation }: Props) {
  const { colors } = useTheme();

  const {
    data,
    birds,
    summary,
    reminders,
    loading,
    refreshing,
    error,
    refresh,
  } = useDashboard();

  function handleReminderPress(reminder: DashboardReminder) {
    if (reminder.type === "deworming") {
      navigation.navigate("Deworming", {
        birdId: reminder.birdId,
        birdName: reminder.birdName,
      });

      return;
    }

    navigation.navigate("DailyLog", {
      birdId: reminder.birdId,
      date: getTodayDate(),
      section: reminder.type,
    });
  }

  if (loading && !data) {
    return (
      <Screen scrollable={false}>
        <View style={styles.loadingContainer}>
          <Feather size={48} strokeWidth={1.3} color={colors.primary} />

          <Text style={[styles.loadingTitle, { color: colors.primary }]}>
            Talon
          </Text>

          <ActivityIndicator color={colors.primary} style={styles.loader} />
        </View>
      </Screen>
    );
  }

  if (!data || !summary) {
    return (
      <Screen>
        <View style={styles.errorContainer}>
          <Text style={[styles.errorTitle, { color: colors.text }]}>
            Unable to load your dashboard
          </Text>

          <Text
            style={[styles.errorDescription, { color: colors.textSecondary }]}
          >
            {error ?? "Please try again."}
          </Text>

          <Button title="Try again" onPress={refresh} loading={refreshing} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={styles.container}>
        {/* Watercolour header */}

        <DashboardHeader
          date={data.date}
          onSettingsPress={() => navigation.navigate("Settings")}
        />

        {error && (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor: colors.dangerLight,
              },
            ]}
          >
            <Text style={[styles.errorBannerText, { color: colors.danger }]}>
              Unable to refresh. Showing previously loaded information.
            </Text>
          </View>
        )}

        {/* My birds */}

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              My birds
            </Text>

            <Text
              style={[styles.sectionCount, { color: colors.textSecondary }]}
            >
              {summary.completedLogs} of {summary.totalBirds} logged
            </Text>
          </View>

          {birds.length > 0 ? (
            <View style={styles.birdList}>
              {birds.map((entry) => (
                <DashboardBirdCard
                  key={entry.bird.id}
                  entry={entry}
                  onProfilePress={() =>
                    navigation.navigate("BirdProfile", {
                      birdId: entry.bird.id,
                    })
                  }
                  onLogPress={() =>
                    navigation.navigate("DailyLog", {
                      birdId: entry.bird.id,
                      date: getTodayDate(),
                      section: "weighing",
                    })
                  }
                />
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Feather size={36} strokeWidth={1.4} color={colors.primary} />

              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No active birds found.
              </Text>
            </View>
          )}
        </View>

        {/* Daily log */}

        <Button
          title="Daily log"
          icon={BookOpen}
          onPress={() =>
            navigation.navigate("DailyLog", {
              date: getTodayDate(),
            })
          }
        />

        {/* Today's overview */}

        <TodaySummary summary={summary} />

        {/* Reminders */}

        <DashboardReminders
          reminders={reminders}
          onReminderPress={handleReminderPress}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xl,
  },

  section: {
    gap: spacing.sm,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },

  sectionTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  sectionCount: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.xs,
  },

  birdList: {
    gap: spacing.md,
  },

  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.display,
    marginTop: spacing.sm,
  },

  loader: {
    marginTop: spacing.lg,
  },

  errorContainer: {
    gap: spacing.md,
    marginTop: spacing.xxxl,
  },

  errorTitle: {
    fontFamily: fonts.heading,
    fontSize: fontSizes.xxl,
  },

  errorDescription: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 22,
  },

  errorBanner: {
    padding: spacing.md,
    borderRadius: radius.md,
  },

  errorBannerText: {
    fontFamily: fonts.medium,
    fontSize: fontSizes.sm,
  },

  emptyCard: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.xxl,
    gap: spacing.md,
  },

  emptyText: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
  },
});
