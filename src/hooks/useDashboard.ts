import { useCallback, useRef, useState } from "react";

import { AppState } from "react-native";

import { useFocusEffect } from "@react-navigation/native";

import { useSQLiteContext } from "expo-sqlite";

import { format } from "date-fns";

import type { DashboardData } from "../types/dashboard";

import { getDashboardData } from "../services/dashboardService";

export function useDashboard() {
  const db = useSQLiteContext();

  const [data, setData] = useState<DashboardData | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);

  const currentDate = useRef(format(new Date(), "yyyy-MM-dd"));

  const loadDashboard = useCallback(
    async (manualRefresh = false) => {
      const currentRequest = ++requestId.current;

      try {
        if (manualRefresh) {
          setRefreshing(true);
        }

        setError(null);

        const result = await getDashboardData(db);

        if (currentRequest !== requestId.current) {
          return;
        }

        const filteredResult: DashboardData = {
          ...result,

          reminders: result.reminders.filter(
            (reminder) => reminder.type !== "hunting",
          ),
        };

        setData(filteredResult);

        currentDate.current = result.date;
      } catch (error) {
        if (currentRequest !== requestId.current) {
          return;
        }

        console.error("Failed to load dashboard:", error);

        setError("Unable to load your dashboard.");
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [db],
  );

  const refresh = useCallback(async () => {
    await loadDashboard(true);
  }, [loadDashboard]);

  useFocusEffect(
    useCallback(() => {
      void loadDashboard();

      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") {
          void loadDashboard();
        }
      });

      const interval = setInterval(() => {
        const today = format(new Date(), "yyyy-MM-dd");

        if (today !== currentDate.current) {
          void loadDashboard();
        }
      }, 60000);

      return () => {
        subscription.remove();
        clearInterval(interval);

        requestId.current += 1;
      };
    }, [loadDashboard]),
  );

  return {
    data,

    birds: data?.birds ?? [],

    summary: data?.summary ?? null,

    reminders: data?.reminders ?? [],

    loading,
    refreshing,
    error,
    refresh,
  };
}
