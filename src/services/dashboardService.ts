import type { SQLiteDatabase } from "expo-sqlite";

import { format, subDays } from "date-fns";

import type {
  DashboardBird,
  DashboardSummary,
  DashboardReminder,
  DashboardData,
} from "../types/dashboard";

import { getBirds, getCurrentFlyingWeight } from "./birdService";

import { getLatestDeworming } from "./dewormingService";

import { getDewormingStatus } from "../utils/dewormingStatus";

import { getDailyLogStatus } from "../utils/dailyLogStatus";

import type { Bird } from "../types/bird";

// Database row types

type DailyLogRow = {
  id: number;
  hunted: number | null;
};

type WeighingRow = {
  weight: number;
  time: string;
};

type CountRow = {
  total: number;
};

// Get a bird's log for a specific date

async function getDailyLog(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<DailyLogRow | null> {
  return db.getFirstAsync<DailyLogRow>(
    `
      SELECT
        id,
        hunted
      FROM dailyLogs
      WHERE birdId = ?
      AND date = ?
      LIMIT 1
    `,
    birdId,
    date,
  );
}

// Get the latest weighing on a specific date

async function getWeightForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<WeighingRow | null> {
  return db.getFirstAsync<WeighingRow>(
    `
      SELECT
        w.weight,
        w.time
      FROM weighings w
      INNER JOIN dailyLogs d
        ON w.dailyLogId = d.id
      WHERE d.birdId = ?
      AND d.date = ?
      ORDER BY
        w.time DESC,
        w.id DESC
      LIMIT 1
    `,
    birdId,
    date,
  );
}

// Check whether feeding has been recorded

async function hasFeedingForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<boolean> {
  const result = await db.getFirstAsync<CountRow>(
    `
      SELECT COUNT(*) AS total
      FROM feedings f
      INNER JOIN dailyLogs d
        ON f.dailyLogId = d.id
      WHERE d.birdId = ?
      AND d.date = ?
    `,
    birdId,
    date,
  );

  return (result?.total ?? 0) > 0;
}

// Get an individual bird's kills

async function getBirdKillsForDate(
  db: SQLiteDatabase,
  birdId: number,
  date: string,
): Promise<number> {
  const result = await db.getFirstAsync<CountRow>(
    `
      SELECT
        COALESCE(SUM(c.quantity), 0) AS total

      FROM catches c

      INNER JOIN catchParticipants cp
        ON cp.catchId = c.id

      INNER JOIN huntingRecords h
        ON cp.huntingRecordId = h.id

      INNER JOIN dailyLogs d
        ON h.dailyLogId = d.id

      WHERE d.birdId = ?
      AND d.date = ?
    `,
    birdId,
    date,
  );

  return result?.total ?? 0;
}

// Get combined kills without counting
// shared catches twice

async function getTotalKillsForDate(
  db: SQLiteDatabase,
  date: string,
): Promise<number> {
  const result = await db.getFirstAsync<CountRow>(
    `
      SELECT
        COALESCE(SUM(c.quantity), 0) AS total

      FROM catches c

      WHERE c.id IN (
        SELECT DISTINCT cp.catchId

        FROM catchParticipants cp

        INNER JOIN huntingRecords h
          ON cp.huntingRecordId = h.id

        INNER JOIN dailyLogs d
          ON h.dailyLogId = d.id

        INNER JOIN birds b
          ON d.birdId = b.id

        WHERE d.date = ?
        AND b.isActive = 1
      )
    `,
    date,
  );

  return result?.total ?? 0;
}

// Build an individual dashboard bird

async function getDashboardBird(
  db: SQLiteDatabase,
  bird: Bird,
  today: string,
  yesterday: string,
): Promise<DashboardBird> {
  const [
    dailyLog,
    todayWeighing,
    yesterdayWeighing,
    hasFeeding,
    flyingWeight,
    todayKills,
    latestDeworming,
  ] = await Promise.all([
    getDailyLog(db, bird.id, today),

    getWeightForDate(db, bird.id, today),

    getWeightForDate(db, bird.id, yesterday),

    hasFeedingForDate(db, bird.id, today),

    getCurrentFlyingWeight(db, bird.id),

    getBirdKillsForDate(db, bird.id, today),

    getLatestDeworming(db, bird.id),
  ]);

  const todayWeight = todayWeighing?.weight ?? null;

  const yesterdayWeight = yesterdayWeighing?.weight ?? null;

  const weightDifference =
    todayWeight !== null && yesterdayWeight !== null
      ? Number((todayWeight - yesterdayWeight).toFixed(1))
      : null;

  const hasWeighing = todayWeighing !== null;

  const hasHuntingEntry =
    dailyLog?.hunted !== null && dailyLog?.hunted !== undefined;

  const hunted = hasHuntingEntry ? dailyLog?.hunted === 1 : null;

  const logStatus = getDailyLogStatus({
    hasDailyLog: dailyLog !== null,
    hasWeighing,
    hasFeeding,
    hasHuntingEntry,
  });

  const nextTreatmentDate = latestDeworming?.nextTreatmentDate ?? null;

  const dewormingStatus = getDewormingStatus(nextTreatmentDate);

  return {
    bird,

    dailyLogId: dailyLog?.id ?? null,

    todayWeight,
    yesterdayWeight,
    weightDifference,

    weighingTime: todayWeighing?.time ?? null,

    flyingWeight: flyingWeight?.weight ?? null,

    todayKills,

    hasWeighing,
    hasFeeding,
    hasHuntingEntry,

    hunted,
    logStatus,

    nextTreatmentDate,
    dewormingStatus,
  };
}

// Build today's combined summary

function buildDashboardSummary(
  birds: DashboardBird[],
  totalKills: number,
): DashboardSummary {
  return {
    totalBirds: birds.length,

    birdsWeighed: birds.filter((bird) => bird.hasWeighing).length,

    birdsFed: birds.filter((bird) => bird.hasFeeding).length,

    completedLogs: birds.filter((bird) => bird.logStatus === "complete").length,

    incompleteLogs: birds.filter((bird) => bird.logStatus === "incomplete")
      .length,

    missingLogs: birds.filter((bird) => bird.logStatus === "missing").length,

    totalKills,
  };
}

// Build dashboard reminders

function buildDashboardReminders(birds: DashboardBird[]): DashboardReminder[] {
  const reminders: DashboardReminder[] = [];

  for (const entry of birds) {
    const { bird, dewormingStatus } = entry;

    // Deworming reminders

    if (
      dewormingStatus.status === "overdue" ||
      dewormingStatus.status === "today" ||
      dewormingStatus.status === "upcoming"
    ) {
      reminders.push({
        id: `deworming-${bird.id}`,

        birdId: bird.id,
        birdName: bird.name,

        type: "deworming",

        priority: dewormingStatus.status === "overdue" ? "urgent" : "warning",

        title: `${bird.name} · Deworming`,

        description: dewormingStatus.label,
      });
    }

    // Missing weighing

    if (!entry.hasWeighing) {
      reminders.push({
        id: `weighing-${bird.id}`,

        birdId: bird.id,
        birdName: bird.name,

        type: "weighing",
        priority: "normal",

        title: `${bird.name} · Weighing`,

        description: "No weight recorded today.",
      });
    }

    // Missing feeding

    if (!entry.hasFeeding) {
      reminders.push({
        id: `feeding-${bird.id}`,

        birdId: bird.id,
        birdName: bird.name,

        type: "feeding",
        priority: "normal",

        title: `${bird.name} · Feeding`,

        description: "No feeding recorded today.",
      });
    }

    // Missing hunting information

    if (entry.dailyLogId !== null && !entry.hasHuntingEntry) {
      reminders.push({
        id: `hunting-${bird.id}`,

        birdId: bird.id,
        birdName: bird.name,

        type: "hunting",
        priority: "normal",

        title: `${bird.name} · Hunting`,

        description: "Hunting activity has not been recorded.",
      });
    }
  }

  const priorityOrder = {
    urgent: 0,
    warning: 1,
    normal: 2,
  };

  return reminders.sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
  );
}

// Retrieve the complete dashboard

export async function getDashboardData(
  db: SQLiteDatabase,
): Promise<DashboardData> {
  const now = new Date();

  const today = format(now, "yyyy-MM-dd");

  const yesterday = format(subDays(now, 1), "yyyy-MM-dd");

  const activeBirds = await getBirds(db);

  const [birds, totalKills] = await Promise.all([
    Promise.all(
      activeBirds.map((bird) => getDashboardBird(db, bird, today, yesterday)),
    ),

    getTotalKillsForDate(db, today),
  ]);

  const summary = buildDashboardSummary(birds, totalKills);

  const reminders = buildDashboardReminders(birds);

  return {
    date: today,
    birds,
    summary,
    reminders,
  };
}
