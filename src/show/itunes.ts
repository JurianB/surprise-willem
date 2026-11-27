// Zoekt een 30-seconden preview via de iTunes Search API (via /api/itunes op de dev-server, i.v.m. CORS).

export interface Preview {
  trackName: string;
  artistName: string;
  collectionName: string;
  previewUrl: string;
  artworkUrl: string;
}

interface Raw {
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
}

const cache = new Map<string, Preview | null>();

const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** Beste treffer voor "titel artiest"; leeg als er niets (met preview) gevonden is. `wantTitle` weegt zwaarder mee. */
export async function findPreview(term: string, wantTitle = ''): Promise<Preview | null> {
  const key = `${term}|${wantTitle}`;
  if (cache.has(key)) return cache.get(key) ?? null;
  let res: Preview | null = null;
  try {
    const r = await fetch(`/api/itunes?term=${encodeURIComponent(term)}`);
    const j = (await r.json()) as { results?: Raw[] };
    const list = (j.results ?? []).filter((x) => x.previewUrl && x.trackName);
    const t = norm(wantTitle || term);
    const words = norm(term).split(' ');
    const score = (x: Raw): number => {
      const name = norm(x.trackName ?? '');
      const hay = norm(`${x.trackName} ${x.artistName}`);
      return (name === t ? 100 : name.includes(t) ? 50 : 0) + words.filter((w) => hay.includes(w)).length;
    };
    const best = [...list].sort((a, b) => score(b) - score(a))[0];
    if (best) {
      res = {
        trackName: best.trackName ?? '',
        artistName: best.artistName ?? '',
        collectionName: best.collectionName ?? '',
        previewUrl: best.previewUrl ?? '',
        artworkUrl: (best.artworkUrl100 ?? '').replace('100x100', '600x600'),
      };
    }
  } catch {
    res = null;
  }
  cache.set(key, res);
  return res;
}
