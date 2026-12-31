import { useCallback, useMemo, useRef, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import type { HuntingRecord, QuarrySpecies } from "../types";

import { getDailyLogByDate } from "../services/dailyLogService";

import { getHuntingForDate } from "../services/huntingService";

import { getQuarrySpecies } from "../services/quarryService";

import {
  getCatchesForDate,
  calculateTotalKills,
  calculateSharedKills,
  calculateIndividualKills,
  type CatchWithDetails,
} from "../services/catchService";

export function useHunting(birdId: number, date: string) {
  const db = useSQLiteContext();

  const [hunted, setHunted] = useState<boolean | null>(null);

  const [huntingRecord, setHuntingRecord] = useState<HuntingRecord | null>(
    null,
  );

  const [quarrySpecies, setQuarrySpecies] = useState<QuarrySpecies[]>([]);

  const [catches, setCatches] = useState<CatchWithDetails[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const loadHunting = useCallback(async () => {
    const currentRequest = ++requestId.current;

    try {
      setLoading(true);
      setError(null);

      const [dailyLog, record, species, catchRecords] = await Promise.all([
        getDailyLogByDate(db, birdId, date),

        getHuntingForDate(db, birdId, date),

        getQuarrySpecies(db),

        getCatchesForDate(db, birdId, date),
      ]);

      if (currentRequest !== requestId.current) {
        return;
      }

      setHunted(dailyLog?.hunted ?? null);

      setHuntingRecord(record);
      setQuarrySpecies(species);
      setCatches(catchRecords);
    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error("Failed to load hunting records:", error);

      setError("Unable to load hunting records.");
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [db, birdId, date]);

  useFocusEffect(
    useCallback(() => {
      void loadHunting();

      return () => {
        requestId.current += 1;
      };
    }, [loadHunting]),
  );

  const totalKills = useMemo(() => calculateTotalKills(catches), [catches]);

  const sharedKills = useMemo(() => calculateSharedKills(catches), [catches]);

  const individualKills = useMemo(
    () => calculateIndividualKills(catches),
    [catches],
  );

  const totalConsumedGrams = useMemo(
    () =>
      Number(
        catches
          .reduce((total, record) => total + record.consumedGrams, 0)
          .toFixed(1),
      ),
    [catches],
  );

  return {
    hunted,
    huntingRecord,
    quarrySpecies,
    catches,

    totalKills,
    sharedKills,
    individualKills,
    totalConsumedGrams,

    loading,
    error,
    refresh: loadHunting,
  };
}
