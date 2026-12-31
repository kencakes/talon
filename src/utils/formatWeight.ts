export function formatWeight(weight: number | null | undefined): string {
  if (weight === null || weight === undefined || !Number.isFinite(weight)) {
    return "—";
  }

  return `${Number(weight.toFixed(1))} g`;
}

export function formatWeightDifference(
  difference: number | null | undefined,
): string {
  if (
    difference === null ||
    difference === undefined ||
    !Number.isFinite(difference)
  ) {
    return "—";
  }

  const rounded = Number(difference.toFixed(1));

  if (rounded === 0) {
    return "0 g";
  }

  const prefix = rounded > 0 ? "+" : "−";

  return `${prefix}${Math.abs(rounded)} g`;
}
