import { useCallback, useMemo, useRef, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import type { FoodType } from "../types";

import { getFoodTypes } from "../services/foodTypeService";

import {
  getFeedingsForDate,
  calculateFeedingSummary,
  type FeedingWithDetails,
} from "../services/feedingService";

export function useFeeding(birdId: number, date: string) {
  const db = useSQLiteContext();

  const [foodTypes, setFoodTypes] = useState<FoodType[]>([]);

  const [feedings, setFeedings] = useState<FeedingWithDetails[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const loadFeeding = useCallback(async () => {
    const currentRequest = ++requestId.current;

    try {
      setLoading(true);
      setError(null);

      const [availableFoods, dailyFeedings] = await Promise.all([
        getFoodTypes(db),

        getFeedingsForDate(db, birdId, date),
      ]);

      if (currentRequest !== requestId.current) {
        return;
      }

      setFoodTypes(availableFoods);
      setFeedings(dailyFeedings);
    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error("Failed to load feeding records:", error);

      setError("Unable to load feeding records.");
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [db, birdId, date]);

  useFocusEffect(
    useCallback(() => {
      void loadFeeding();

      return () => {
        requestId.current += 1;
      };
    }, [loadFeeding]),
  );

  const providedFeedings = useMemo(
    () => feedings.filter((feeding) => feeding.source === "provided"),
    [feedings],
  );

  const caughtFeedings = useMemo(
    () => feedings.filter((feeding) => feeding.source === "caught"),
    [feedings],
  );

  const summary = useMemo(() => calculateFeedingSummary(feedings), [feedings]);

  return {
    foodTypes,
    feedings,
    providedFeedings,
    caughtFeedings,
    summary,
    loading,
    error,
    refresh: loadFeeding,
  };
}
