export type FoodUnit = "grams" | "pieces";

export type FoodSource = "provided" | "caught";

export interface FoodType {
  id: number;

  name: string;
  defaultUnit: FoodUnit;

  isActive: boolean;

  createdAt: string;
  updatedAt: string;
}

export interface Feeding {
  id: number;
  dailyLogId: number;

  foodTypeId: number | null;
  catchId: number | null;

  source: FoodSource;

  amount: number;
  unit: FoodUnit;

  weightInGrams: number | null;

  time: string | null;
  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export type CreateFoodType = Omit<FoodType, "id" | "createdAt" | "updatedAt">;

export type CreateFeeding = Omit<Feeding, "id" | "createdAt" | "updatedAt">;

export type UpdateFeeding = Partial<CreateFeeding>;
