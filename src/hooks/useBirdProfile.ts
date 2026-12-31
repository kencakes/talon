import { useCallback, useState } from "react";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import { getBirdById, getCurrentFlyingWeight } from "../services/birdService";

import type { Bird, FlyingWeight } from "../types";

export function useBirdProfile(birdId: number) {
  const db = useSQLiteContext();

  const [bird, setBird] = useState<Bird | null>(null);

  const [flyingWeight, setFlyingWeight] = useState<FlyingWeight | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [birdData, weightData] = await Promise.all([
        getBirdById(db, birdId),
        getCurrentFlyingWeight(db, birdId),
      ]);

      if (!birdData) {
        setBird(null);
        setError("Bird not found.");
        return;
      }

      setBird(birdData);
      setFlyingWeight(weightData);
    } catch (error) {
      console.error("Failed to load bird profile:", error);

      setError("Unable to load this profile.");
    } finally {
      setLoading(false);
    }
  }, [db, birdId]);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile]),
  );

  return {
    bird,
    flyingWeight,
    loading,
    error,
    refresh: loadProfile,
  };
}
