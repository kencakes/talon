import { useCallback, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import type { DewormingRecord } from "../types";

import { getDewormingRecords } from "../services/dewormingService";

import { getDewormingStatus } from "../utils/dewormingStatus";

export function useDeworming(birdId: number) {
  const db = useSQLiteContext();

  const [records, setRecords] = useState<DewormingRecord[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await getDewormingRecords(db, birdId);

      setRecords(result);
    } catch (error) {
      console.error("Failed to load deworming records:", error);

      setError("Unable to load deworming records.");
    } finally {
      setLoading(false);
    }
  }, [db, birdId]);

  useFocusEffect(
    useCallback(() => {
      void loadRecords();
    }, [loadRecords]),
  );

  const latestRecord = records[0] ?? null;

  const previousRecords = records.slice(1);

  const nextTreatmentDate = latestRecord?.nextTreatmentDate ?? null;

  const treatmentStatus = getDewormingStatus(nextTreatmentDate);

  return {
    records,
    latestRecord,
    previousRecords,
    nextTreatmentDate,
    treatmentStatus,
    loading,
    error,
    refresh: loadRecords,
  };
}
