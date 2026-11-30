import type { Item } from './data';

export interface Avatar {
  emoji: string;
  color: string;
  photo?: string; // selfie (data-URL) van een telefoon-bieder
}

export interface Bidder {
  name: string;
  avatar: Avatar;
  budget: number;
}

const EMOJIS = ['🧔', '👩‍🦰', '👨‍🦲', '👵', '👴', '🧑‍🎤', '👩‍🔧', '🧑‍🚀', '🦸', '🧙', '🐻', '🦊', '🐸', '🐼'];
const COLORS = ['#ff6b6b', '#ffd24a', '#4ad0ff', '#7dff6a', '#c77dff', '#ff9f43', '#2fd6a8'];

// Lekker oud-Hollandse namen (max 10 tekens, passen dus altijd op het scherm).
const NAMES = [
  'Cornelis', 'Geertruida', 'Pieter', 'Hendrik', 'Trijntje', 'Jacobus', 'Aaltje', 'Gerrit', 'Neeltje', 'Klaas', 'Dirkje', 'Teunis',
];

function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

export function avatarFor(name: string): Avatar {
  const h = hash(name.toLowerCase());
  return { emoji: EMOJIS[h % EMOJIS.length], color: COLORS[(h >>> 3) % COLORS.length] };
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Kiest 4 bieders; hun budget schommelt rond de marktwaarde (soms onder Willems inkoopprijs!). */
export function pickBidders(item: Item): Bidder[] {
  return shuffle(NAMES)
    .slice(0, 4)
    .map((name) => ({
      name,
      avatar: avatarFor(name),
      budget: Math.round(item.waarde * (0.72 + Math.random() * 0.36)),
    }));
}
