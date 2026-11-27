import type { Overrides } from './overrides';
import type { Flow } from './plan';

/** Positie/grootte van een element op een pagina (verschuiving in px, schaal, optionele breedte). */
export interface Layout {
  x?: number;
  y?: number;
  s?: number;
  w?: number;
  /** Verwijderd uit de pagina (✕ in de bewerk-modus); terug te zetten met ↩. */
  hidden?: boolean;
}
export interface ShowConfig {
  acts: Overrides;
  layout: Record<string, Record<string, Layout>>;
  /** Volgorde van de pagina's (ids). */
  /** Tekstopmaak per pagina en tekstveld. */
  text?: Record<string, Record<string, TextFmt>>;
  order?: string[];
  /** Verwijderde pagina's (id's); terug te halen in de bewerk-modus. */
  hidden?: string[];
  /** Globale doorloop-instellingen. */
  flow?: Partial<Flow>;
}

/** Opmaak van een tekstblok. */
export interface TextFmt {
  align?: 'left' | 'center' | 'right';
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  /** Vermenigvuldiger van de standaard lettergrootte (1 = standaard). */
  size?: number;
  color?: string;
}

export const EMPTY_CONFIG: ShowConfig = { acts: {}, layout: {} };
const LEGACY_KEY = 'willem-plan-overrides';

/** De config staat in het project (config/show.json) en is daarmee leidend; de browser bewaart niets. */
export async function fetchConfig(): Promise<{ config: ShowConfig; server: boolean }> {
  try {
    const r = await fetch('/api/config', { cache: 'no-store' });
    if (!r.ok) throw new Error('config');
    const j = (await r.json()) as Partial<ShowConfig>;
    const config: ShowConfig = { acts: j.acts ?? {}, layout: j.layout ?? {}, order: j.order, flow: j.flow, text: j.text, hidden: Array.isArray(j.hidden) ? j.hidden : undefined };
    // eenmalig overnemen wat eerder in de browser was bewaard
    if (Object.keys(config.acts).length === 0) {
      try {
        const old = localStorage.getItem(LEGACY_KEY);
        if (old) {
          config.acts = JSON.parse(old) as Overrides;
          void saveConfig(config);
        }
      } catch {
        /* negeren */
      }
    }
    return { config, server: true };
  } catch {
    return { config: EMPTY_CONFIG, server: false };
  }
}

let timer: number | undefined;
let latest: ShowConfig | null = null;
let listeners: Array<(s: 'saving' | 'ok' | 'err') => void> = [];

export function onSaveStatus(cb: (s: 'saving' | 'ok' | 'err') => void): () => void {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}
const emit = (s: 'saving' | 'ok' | 'err') => listeners.forEach((l) => l(s));

/** Schrijft naar config/show.json (met korte vertraging zodat slepen niet elke pixel opslaat). */
export function saveConfig(c: ShowConfig): Promise<void> {
  latest = c;
  emit('saving');
  window.clearTimeout(timer);
  return new Promise((resolve) => {
    timer = window.setTimeout(async () => {
      try {
        const r = await fetch('/api/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(latest) });
        emit(r.ok ? 'ok' : 'err');
      } catch {
        emit('err');
      }
      resolve();
    }, 400);
  });
}
