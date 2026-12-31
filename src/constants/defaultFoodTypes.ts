import type { CreateFoodType } from "../types";

export const defaultFoodTypes: CreateFoodType[] = [
  {
    name: "Quail",
    defaultUnit: "grams",
    isActive: true,
  },
  {
    name: "Pigeon",
    defaultUnit: "grams",
    isActive: true,
  },
  {
    name: "Day-old chick",
    defaultUnit: "pieces",
    isActive: true,
  },
];
