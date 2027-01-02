export const providedNames = ['Quail', 'Pigeon', 'Day-old chick'] as const;
export function providedOptions<T extends { name: string }>(
  foods: readonly T[],
) {
  return providedNames.flatMap((name) => {
    const match = foods.find(
      (f) => f.name.trim().toLowerCase() === name.toLowerCase(),
    );
    return match ? [{ ...match, name }] : [];
  });
}
