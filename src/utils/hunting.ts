import type { CatchWithDetails } from "../services/catchService";

export interface QuarryBreakdown {
  speciesId: number;
  name: string;
  quantity: number;
  percentage: number;
}

export function formatKillCount(quantity: number): string {
  return `${quantity} ${quantity === 1 ? "kill" : "kills"}`;
}

export function formatAttempts(quantity: number | null): string {
  if (quantity === null) {
    return "Not recorded";
  }

  return `${quantity} ${quantity === 1 ? "attempt" : "attempts"}`;
}

export function calculateHuntingSuccessRate(
  successfulAttempts: number,
  totalAttempts: number | null,
): number | null {
  if (
    totalAttempts === null ||
    totalAttempts <= 0 ||
    successfulAttempts < 0 ||
    successfulAttempts > totalAttempts
  ) {
    return null;
  }

  return Number(((successfulAttempts / totalAttempts) * 100).toFixed(1));
}

export function formatSuccessRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) {
    return "—";
  }

  return `${rate}%`;
}

export function getQuarryBreakdown(
  catches: CatchWithDetails[],
): QuarryBreakdown[] {
  const grouped = new Map<
    number,
    {
      name: string;
      quantity: number;
    }
  >();

  let total = 0;

  for (const record of catches) {
    total += record.quantity;

    const existing = grouped.get(record.quarrySpeciesId);

    if (existing) {
      existing.quantity += record.quantity;
    } else {
      grouped.set(record.quarrySpeciesId, {
        name: record.quarryName,
        quantity: record.quantity,
      });
    }
  }

  if (total === 0) {
    return [];
  }

  return Array.from(grouped.entries())
    .map(([speciesId, data]) => ({
      speciesId,
      name: data.name,
      quantity: data.quantity,

      percentage: Number(((data.quantity / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.quantity - a.quantity);
}
