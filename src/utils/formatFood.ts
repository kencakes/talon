import type { FoodUnit } from '../types';
import type { FeedingSummary } from '../services/feedingService';

export function formatFoodAmount(amount: number, unit: FoodUnit): string {
  const rounded = Number(amount.toFixed(1));
  if (unit === 'grams') return `${rounded} g`;
  return `${rounded} ${rounded === 1 ? 'piece' : 'pieces'}`;
}

export function formatFoodTotal(summary: FeedingSummary): string {
  const { totalGrams, unweighedPieces, totalFeedings } = summary;
  if (!totalFeedings) return '—';
  const parts: string[] = [];
  if (totalGrams > 0) parts.push(formatFoodAmount(totalGrams, 'grams'));
  if (unweighedPieces > 0) parts.push(formatFoodAmount(unweighedPieces, 'pieces'));
  return parts.join(' + ') || '—';
}

export function getFoodIllustration(name: string):
  'quail' | 'pigeon' | 'chick' | 'mouse' | 'rat' | 'frog' | null {
  switch (name.trim().toLowerCase()) {
    case 'quail': return 'quail';
    case 'pigeon': return 'pigeon';
    case 'day-old chick':
    case 'day old chick':
    case 'one-day-old chick':
    case 'chick': return 'chick';
    case 'mouse':
    case 'mice': return 'mouse';
    case 'frog': case 'frogs': return 'frog';
    case 'rat':
    case 'rats': return 'rat';
    default: return null;
  }
}
