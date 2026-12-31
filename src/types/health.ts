export interface DewormingRecord {
  id: number;
  birdId: number;

  date: string;

  productName: string;
  dosage: string | null;

  nextTreatmentDate: string | null;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export type CreateDewormingRecord = Omit<
  DewormingRecord,
  "id" | "createdAt" | "updatedAt"
>;

export type UpdateDewormingRecord = Partial<CreateDewormingRecord>;
