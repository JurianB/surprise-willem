import { audioHeldMs, duckMusic } from '../sound';

/** Volume van een audio-element vloeiend laten lopen. */
export function fadeVolume(a: HTMLAudioElement, to: number, ms: number, done?: () => void): () => void {
  const from = a.volume;
  const start = performance.now();
  let raf = 0;
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / Math.max(1, ms));
    a.volume = Math.max(0, Math.min(1, from + (to - from) * p));
    if (p < 1) raf = requestAnimationFrame(step);
    else done?.();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/** Speelt een audio-element met fade-in en dempt de achtergrondmuziek. Geeft een stop-functie met fade-out terug. */
export function playFaded(a: HTMLAudioElement, volume: number, inMs = 800, outMs = 700): { stop: () => void } {
  a.volume = 0;
  const release = duckMusic();
  let cancel = () => undefined as void;
  let stopped = false;
  const startT = window.setTimeout(() => {
    if (stopped) return;
    a.play().then(() => { cancel = fadeVolume(a, volume, inMs); }).catch(() => release());
  }, audioHeldMs());
  return {
    stop: () => {
      stopped = true;
      clearTimeout(startT);
      cancel();
      fadeVolume(a, 0, outMs, () => a.pause());
      window.setTimeout(release, outMs);
    },
  };
}
