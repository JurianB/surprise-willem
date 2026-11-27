import { createContext, useContext } from 'react';
import { SLOGANS } from './data';

// Alle instelbare spelregels. Aan te passen via het geheime menu (toets S).

export type InterludeId = 'kermis' | 'werkplaats' | 'finale';

export interface LevelCfg {
  /** Totale winst (€) waarbij de volgende gedichtpagina opengaat. */
  winst: number;
  /** Tussenscène die daarna volgt (de laatste pagina eindigt altijd in de finale). */
  interlude: 'kermis' | 'werkplaats' | 'geen';
}

export interface Level {
  page: number;
  winst: number;
  interlude: InterludeId | 'geen';
}

export interface Settings {
  auctionSeconds: number;
  adIntervalSeconds: number;
  sloganIntervalSeconds: number;
  /** Max. verhoging per bod, in % van de vraagprijs. */
  stepPct: number;
  /** Hoogst mogelijke bod, in % van de vraagprijs. */
  maxPricePct: number;
  /** Kans (%) op een willekeurige gebeurtenis na een veiling. */
  eventChance: number;
  /** Na hoeveel seconden de knop 'gedicht gelezen' actief wordt. */
  poemReadSeconds: number;
  /** Hoe vaak één telefoon-bieder op dezelfde advertentie mag bieden. */
  maxBidsPerUser: number;
  /** Speel public/audio/kermis-refrein.mp3 af op de kermis-pagina (als het bestand bestaat). */
  kermisMusic: boolean;
  /** Na hoeveel seconden een gehouden advertentie (Willem weigerde) uit de winkel verdwijnt. */
  keptRemoveSeconds: number;
  /** Cadeau-tussendialoog na een verkoop: seconden voordat de knop actief wordt (0 = geen dialoog). */
  giftSeconds: number;
  levels: LevelCfg[];
  slogans: string[];
}

// Balans (gesimuleerd voor een woonkamer met ±4-9 spelers): alleen NPC's levert ±€330 winst op,
// een gemiddelde kamer ±€550, een heel actieve kamer ±€800+. Zo is het hele spel ~3,5-5 minuten.
export const DEFAULT_SETTINGS: Settings = {
  auctionSeconds: 20, // lang genoeg voor een biedstrijd, kort genoeg om spannend te blijven
  adIntervalSeconds: 12, // een nieuwe advertentie bijna net zo snel als een veiling duurt: er is altijd keuze
  sloganIntervalSeconds: 7,
  stepPct: 5, // max. verhoging per bod (% van de vraagprijs)
  maxPricePct: 110, // plafond: niemand betaalt meer dan 110% van de vraagprijs
  eventChance: 30, // ~2 gebeurtenissen per spel (60% pech, 40% geluk)
  poemReadSeconds: 15, // tijd om het gedicht voor te lezen voor de knop actief wordt
  maxBidsPerUser: 3, // per persoon per advertentie
  kermisMusic: true,
  keptRemoveSeconds: 10,
  giftSeconds: 20,
  levels: [
    { winst: 100, interlude: 'kermis' }, // na ±2 veilingen
    { winst: 250, interlude: 'werkplaats' }, // na ±4-5 veilingen
    { winst: 420, interlude: 'geen' }, // alleen haalbaar met een gezellige, biedende kamer (anders: einde na alle 8)
  ],
  slogans: SLOGANS,
};

const KEY = 'willem-settings';

function num(v: unknown, d: number, min: number, max: number): number {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
}

export function sanitize(p: Partial<Settings>): Settings {
  const d = DEFAULT_SETTINGS;
  const levels = Array.isArray(p.levels) && p.levels.length > 0
    ? p.levels.slice(0, 8).map((l, i) => ({
        winst: num(l?.winst, d.levels[Math.min(i, d.levels.length - 1)].winst, 0, 10000),
        interlude: (l?.interlude === 'kermis' || l?.interlude === 'werkplaats' ? l.interlude : 'geen') as LevelCfg['interlude'],
      }))
    : d.levels;
  const slogans = Array.isArray(p.slogans) ? p.slogans.map((s) => String(s).trim()).filter(Boolean) : [];
  return {
    auctionSeconds: num(p.auctionSeconds, d.auctionSeconds, 5, 120),
    adIntervalSeconds: num(p.adIntervalSeconds, d.adIntervalSeconds, 3, 300),
    sloganIntervalSeconds: num(p.sloganIntervalSeconds, d.sloganIntervalSeconds, 2, 60),
    stepPct: num(p.stepPct, d.stepPct, 1, 50),
    maxPricePct: num(p.maxPricePct, d.maxPricePct, 100, 300),
    eventChance: num(p.eventChance, d.eventChance, 0, 100),
    poemReadSeconds: num(p.poemReadSeconds, d.poemReadSeconds, 0, 120),
    maxBidsPerUser: num(p.maxBidsPerUser, d.maxBidsPerUser, 1, 50),
    kermisMusic: p.kermisMusic !== false,
    giftSeconds: num(p.giftSeconds, d.giftSeconds, 0, 120),
    keptRemoveSeconds: num(p.keptRemoveSeconds, d.keptRemoveSeconds, 1, 300),
    levels,
    slogans: slogans.length ? slogans : d.slogans,
  };
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitize(JSON.parse(raw) as Partial<Settings>);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* geen opslag: negeren */
  }
}

/** Pagina 1 = uitleg (bij de start). Level i opent pagina i+2; de laatste level eindigt in de finale. */
export function buildLevels(s: Settings): Level[] {
  return s.levels.map((l, i) => ({
    page: i + 2,
    winst: l.winst,
    interlude: i === s.levels.length - 1 ? 'finale' : l.interlude,
  }));
}

export const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);

export function useSettings(): Settings {
  return useContext(SettingsContext);
}
