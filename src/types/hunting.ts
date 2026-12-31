export interface HuntingRecord {
  id: number;
  dailyLogId: number;

  attempts: number | null;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface QuarrySpecies {
  id: number;

  name: string;
  isActive: boolean;

  createdAt: string;
  updatedAt: string;
}

export interface CatchRecord {
  id: number;

  quarrySpeciesId: number;

  quantity: number;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface CatchParticipant {
  catchId: number;
  huntingRecordId: number;
}

export type CreateHuntingRecord = Omit<
  HuntingRecord,
  "id" | "createdAt" | "updatedAt"
>;

export type CreateQuarrySpecies = Omit<
  QuarrySpecies,
  "id" | "createdAt" | "updatedAt"
>;

export type CreateCatchRecord = Omit<
  CatchRecord,
  "id" | "createdAt" | "updatedAt"
>;
