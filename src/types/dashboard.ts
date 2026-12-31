import type { Bird } from "./bird";

import type { DailyLogStatus } from "./dailyLog";

import type { DewormingStatusInfo } from "../utils/dewormingStatus";

export interface DashboardBird {
  bird: Bird;

  dailyLogId: number | null;

  todayWeight: number | null;
  yesterdayWeight: number | null;

  weightDifference: number | null;

  weighingTime: string | null;

  flyingWeight: number | null;

  todayKills: number;

  hasWeighing: boolean;
  hasFeeding: boolean;
  hasHuntingEntry: boolean;

  hunted: boolean | null;

  logStatus: DailyLogStatus;

  nextTreatmentDate: string | null;

  dewormingStatus: DewormingStatusInfo;
}

export interface DashboardSummary {
  totalBirds: number;

  birdsWeighed: number;
  birdsFed: number;

  completedLogs: number;
  incompleteLogs: number;
  missingLogs: number;

  totalKills: number;
}

export type ReminderType = "weighing" | "feeding" | "hunting" | "deworming";

export type ReminderPriority = "normal" | "warning" | "urgent";

export interface DashboardReminder {
  id: string;

  birdId: number;
  birdName: string;

  type: ReminderType;
  priority: ReminderPriority;

  title: string;
  description: string;
}

export interface DashboardData {
  date: string;

  birds: DashboardBird[];

  summary: DashboardSummary;

  reminders: DashboardReminder[];
}
