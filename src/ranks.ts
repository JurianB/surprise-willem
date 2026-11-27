export interface Rank {
  emoji: string;
  name: string;
}

// Handelaarsrangen: rang n hoort bij gedichtpagina n.
export const RANKS: Rank[] = [
  { emoji: '🐣', name: 'Rookie' },
  { emoji: '🛒', name: 'Beginner' },
  { emoji: '💼', name: 'Slimme Handelaar' },
  { emoji: '🦈', name: 'Marktplaats-Haai' },
  { emoji: '🏆', name: 'Winkelmagnaat' },
  { emoji: '🐺', name: 'Wolf van Willems Warenhuis' },
  { emoji: '🚀', name: 'Handelslegende' },
  { emoji: '👑', name: 'Koning der Koopjes' },
  { emoji: '🌟', name: 'Wereldwonder' },
];

export function rankFor(page: number): Rank {
  return RANKS[Math.min(Math.max(page, 1), RANKS.length) - 1];
}
