const KEY = 'willem-opening-target';

export function loadTarget(): number | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function saveTarget(ms: number | null): void {
  try {
    if (ms === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(ms));
  } catch {
    /* geen opslag beschikbaar: negeren */
  }
}
