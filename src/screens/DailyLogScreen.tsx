import { useEffect, useState } from "react";

import { View, Text, StyleSheet, ActivityIndicator } from "react-native";

import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

import type { BottomTabParamList } from "../navigation/types";

import type { Bird } from "../types";

import Screen from "../components/ui/Screen";
import Button from "../components/ui/Button";

import BirdSelector from "../components/dailyLog/BirdSelector";

import DateSelector from "../components/dailyLog/DateSelector";

import WeighingSection from "../components/dailyLog/WeighingSection";

import FeedingSection from "../components/dailyLog/FeedingSection";

import HuntingSection from "../components/dailyLog/HuntingSection";

import ObservationsSection from "../components/dailyLog/ObservationsSection";

import { useTheme } from "../hooks/useTheme";
import { useBirds } from "../hooks/useBirds";
import { useDailyLog } from "../hooks/useDailyLog";

import { getTodayDate } from "../utils/dateTime";

import { fonts, fontSizes } from "../theme/typography";

import { spacing, radius } from "../theme/spacing";

type Props = BottomTabScreenProps<BottomTabParamList, "DailyLog">;

export default function DailyLogScreen({ route, navigation }: Props) {
  const { colors } = useTheme();

  const {
    birds,
    loading: birdsLoading,
    error: birdsError,
    refresh: refreshBirds,
  } = useBirds();

  const [selectedBirdId, setSelectedBirdId] = useState<number | null>(
    route.params?.birdId ?? null,
  );

  const [selectedDate, setSelectedDate] = useState(
    route.params?.date ?? getTodayDate(),
  );

  const [busy, setBusy] = useState(false);

  // Select an available bird

  useEffect(() => {
    if (birds.length === 0) {
      return;
    }

    const exists = birds.some((bird) => bird.id === selectedBirdId);

    if (!exists) {
      setSelectedBirdId(birds[0].id);
    }
  }, [birds, selectedBirdId]);

  // Handle navigation from other screens

  useEffect(() => {
    if (!route.params) {
      return;
    }

    if (route.params.birdId !== undefined) {
      setSelectedBirdId(route.params.birdId);
    }

    if (route.params.date) {
      setSelectedDate(route.params.date);
    }

    if (route.params.birdId !== undefined || route.params.date !== undefined) {
      navigation.setParams({
        birdId: undefined,
        date: undefined,
        section: undefined,
      });
    }
  }, [route.params, navigation]);

  const selectedBird = birds.find((bird) => bird.id === selectedBirdId);

  if (birdsLoading && birds.length === 0) {
    return (
      <Screen>
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      </Screen>
    );
  }

  if (birdsError) {
    return (
      <Screen>
        <View style={styles.container}>
          <Text style={[styles.body, { color: colors.danger }]}>
            {birdsError}
          </Text>

          <Button title="Try again" onPress={refreshBirds} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.container}>
        {/* Header */}

        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.primary }]}>
            Daily log
          </Text>

          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Record daily measurements and observations.
          </Text>
        </View>

        {/* Bird selection */}

        <BirdSelector
          birds={birds}
          selectedBirdId={selectedBirdId}
          onSelect={setSelectedBirdId}
          disabled={busy}
        />

        {/* Date selection */}

        <DateSelector
          date={selectedDate}
          onChange={setSelectedDate}
          disabled={busy}
        />

        {/* Daily records */}

        {selectedBird ? (
          <DailyLogContent
            key={`${selectedBird.id}-${selectedDate}`}
            birdId={selectedBird.id}
            birds={birds}
            date={selectedDate}
            onBusyChange={setBusy}
          />
        ) : (
          <View
            style={[
              styles.emptyState,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.body, { color: colors.textSecondary }]}>
              No bird selected.
            </Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

type ContentProps = {
  birdId: number;
  birds: Bird[];
  date: string;
  onBusyChange: (busy: boolean) => void;
};

function DailyLogContent({ birdId, birds, date, onBusyChange }: ContentProps) {
  const { colors } = useTheme();

  const [feedingRevision, setFeedingRevision] = useState(0);

  const {
    weighings,
    yesterdayWeighing,
    flyingWeight,
    loading,
    error,
    refresh,
  } = useDailyLog(birdId, date);

  return (
    <View style={styles.container}>
      {/* Weighing */}

      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : error ? (
        <View style={styles.container}>
          <Text style={[styles.body, { color: colors.danger }]}>{error}</Text>

          <Button title="Try again" onPress={refresh} />
        </View>
      ) : (
        <WeighingSection
          birdId={birdId}
          date={date}
          weighings={weighings}
          yesterdayWeight={yesterdayWeighing?.weight ?? null}
          flyingWeight={flyingWeight?.weight ?? null}
          onSaved={refresh}
          onBusyChange={onBusyChange}
        />
      )}

      {/* Feeding */}

      <FeedingSection
        key={`feeding-${feedingRevision}`}
        birdId={birdId}
        date={date}
        onBusyChange={onBusyChange}
      />

      {/* Hunting */}

      <HuntingSection
        birdId={birdId}
        birds={birds}
        date={date}
        onBusyChange={onBusyChange}
        onSaved={() => {
          setFeedingRevision((previous) => previous + 1);
        }}
      />

      {/* Observations */}

      <ObservationsSection
        birdId={birdId}
        date={date}
        onBusyChange={onBusyChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },

  header: {
    gap: spacing.xs,
  },

  title: {
    fontFamily: fonts.headingBold,
    fontSize: fontSizes.xxxl,
  },

  subtitle: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.sm,
    lineHeight: 20,
  },

  loader: {
    marginTop: spacing.xxxl,
  },

  body: {
    fontFamily: fonts.regular,
    fontSize: fontSizes.md,
    lineHeight: 22,
  },

  emptyState: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: "center",
  },
});
