import { useCallback, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import type { FlyingWeight } from "../types";

import { getFlyingWeightHistory } from "../services/birdService";

import {
  getLatestWeighing,
  type WeighingWithDate,
} from "../services/weighingService";

export function useFlyingWeights(birdId: number) {
  const db = useSQLiteContext();

  const [history, setHistory] = useState<FlyingWeight[]>([]);

  const [latestWeighing, setLatestWeighing] = useState<WeighingWithDate | null>(
    null,
  );

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const loadWeights = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [weightHistory, latest] = await Promise.all([
        getFlyingWeightHistory(db, birdId),
        getLatestWeighing(db, birdId),
      ]);

      setHistory(weightHistory);
      setLatestWeighing(latest);
    } catch (error) {
      console.error("Failed to load flying weights:", error);

      setError("Unable to load flying weights.");
    } finally {
      setLoading(false);
    }
  }, [db, birdId]);

  useFocusEffect(
    useCallback(() => {
      void loadWeights();
    }, [loadWeights]),
  );

  const currentWeight =
    history.find((record) => record.endDate === null) ?? null;

  const previousWeights = history.filter((record) => record.endDate !== null);

  const difference =
    currentWeight && latestWeighing
      ? latestWeighing.weight - currentWeight.weight
      : null;

  return {
    history,
    currentWeight,
    previousWeights,
    latestWeighing,
    difference,
    loading,
    error,
    refresh: loadWeights,
  };
}
