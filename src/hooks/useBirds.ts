import { useCallback, useState } from "react";

import { useSQLiteContext } from "expo-sqlite";

import { useFocusEffect } from "@react-navigation/native";

import { getBirds } from "../services/birdService";

import type { Bird } from "../types";

export function useBirds() {
  const db = useSQLiteContext();

  const [birds, setBirds] = useState<Bird[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const loadBirds = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const result = await getBirds(db);

      setBirds(result);
    } catch (error) {
      console.error("Failed to load birds:", error);

      setError("Unable to load your birds.");
    } finally {
      setLoading(false);
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void loadBirds();
    }, [loadBirds]),
  );

  return {
    birds,
    loading,
    error,
    refresh: loadBirds,
  };
}
