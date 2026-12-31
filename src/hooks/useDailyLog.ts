import { useCallback, useRef, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import { format, parseISO, subDays } from "date-fns";

import type { DailyLog, Weighing, FlyingWeight } from "../types";

import { getDailyLogByDate } from "../services/dailyLogService";

import {
  getWeighingsForDate,
  getLatestWeighingForDate,
} from "../services/weighingService";

import { getFlyingWeightHistory } from "../services/birdService";

export function useDailyLog(birdId: number | null, date: string) {
  const db = useSQLiteContext();

  const [dailyLog, setDailyLog] = useState<DailyLog | null>(null);

  const [weighings, setWeighings] = useState<Weighing[]>([]);

  const [yesterdayWeighing, setYesterdayWeighing] = useState<Weighing | null>(
    null,
  );

  const [flyingWeight, setFlyingWeight] = useState<FlyingWeight | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const loadDailyLog = useCallback(async () => {
    const currentRequest = ++requestId.current;

    if (birdId === null) {
      setDailyLog(null);
      setWeighings([]);
      setYesterdayWeighing(null);
      setFlyingWeight(null);
      setLoading(false);

      return;
    }

    try {
      setLoading(true);
      setError(null);

      const yesterday = format(subDays(parseISO(date), 1), "yyyy-MM-dd");

      const [log, measurements, previousWeighing, flyingWeightHistory] =
        await Promise.all([
          getDailyLogByDate(db, birdId, date),

          getWeighingsForDate(db, birdId, date),

          getLatestWeighingForDate(db, birdId, yesterday),

          getFlyingWeightHistory(db, birdId),
        ]);

      if (currentRequest !== requestId.current) {
        return;
      }

      // Find the flying weight applicable
      // to the selected date

      const applicableFlyingWeight =
        flyingWeightHistory.find(
          (record) =>
            record.startDate <= date &&
            (record.endDate === null || record.endDate > date),
        ) ?? null;

      setDailyLog(log);
      setWeighings(measurements);
      setYesterdayWeighing(previousWeighing);
      setFlyingWeight(applicableFlyingWeight);
    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error("Failed to load daily log:", error);

      setDailyLog(null);
      setWeighings([]);
      setYesterdayWeighing(null);
      setFlyingWeight(null);

      setError("Unable to load daily log.");
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [db, birdId, date]);

  useFocusEffect(
    useCallback(() => {
      void loadDailyLog();

      return () => {
        requestId.current += 1;
      };
    }, [loadDailyLog]),
  );

  const latestWeighing = weighings[0] ?? null;

  const weightDifference =
    latestWeighing && yesterdayWeighing
      ? Number((latestWeighing.weight - yesterdayWeighing.weight).toFixed(1))
      : null;

  const flyingWeightDifference =
    latestWeighing && flyingWeight
      ? Number((latestWeighing.weight - flyingWeight.weight).toFixed(1))
      : null;

  return {
    dailyLog,
    weighings,
    latestWeighing,
    yesterdayWeighing,
    flyingWeight,
    weightDifference,
    flyingWeightDifference,
    loading,
    error,
    refresh: loadDailyLog,
  };
}
