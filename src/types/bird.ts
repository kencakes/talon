export type BirdSex = "male" | "female" | "unknown";

export interface Bird {
  id: number;
  name: string;
  species: string;
  scientificName: string;

  sex: BirdSex;
  hatchDate: string | null;

  ringNumber: string | null;
  microchipNumber: string | null;

  photoUri: string | null;

  notes: string | null;

  isActive: boolean;

  createdAt: string;
  updatedAt: string;
}

export interface FlyingWeight {
  id: number;
  birdId: number;

  weight: number;

  startDate: string;
  endDate: string | null;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export type CreateBird = Omit<Bird, "id" | "createdAt" | "updatedAt">;

export type UpdateBird = Partial<CreateBird>;

export type CreateFlyingWeight = Omit<
  FlyingWeight,
  "id" | "createdAt" | "updatedAt"
>;
