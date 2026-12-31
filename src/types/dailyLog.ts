export type Behaviour =
  | "calm"
  | "alert"
  | "restless"
  | "agitated"
  | "lethargic"
  | "other";

export type Responsiveness =
  | "excellent"
  | "good"
  | "average"
  | "poor"
  | "very_poor";

export interface DailyLog {
  id: number;
  birdId: number;

  date: string;

  behaviour: Behaviour | null;
  responsiveness: Responsiveness | null;

  comments: string | null;

  hunted: boolean | null;

  createdAt: string;
  updatedAt: string;
}

export interface Weighing {
  id: number;
  dailyLogId: number;

  time: string;
  weight: number;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export type DailyLogStatus = "complete" | "incomplete" | "missing";

export type CreateDailyLog = Omit<DailyLog, "id" | "createdAt" | "updatedAt">;

export type UpdateDailyLog = Partial<CreateDailyLog>;

export type CreateWeighing = Omit<Weighing, "id" | "createdAt" | "updatedAt">;
