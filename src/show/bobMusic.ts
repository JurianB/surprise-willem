import { audioHeldMs, duckMusic } from '../sound';
import { fadeVolume } from './fade';

/**
 * Het Bob-de-Bouwer-thema van de bouwquiz. Eén gedeeld audio-element, zodat de muziek ook doorloopt van het introscherm
 * naar de quizvragen; ShowApp stopt hem zodra je het bouwquiz-deel verlaat.
 * Aan het eind van het nummer faadt hij weg en daarna weer in (geen harde herhaling).
 */
const END_FADE_MS = 1500;
const IN_FADE_MS = 1500;

let audio: HTMLAudioElement | null = null;
let release: (() => void) | null = null;
let target = 0.8;
let cancelFade: () => void = () => undefined;
let fadingOut = false;
let startT: number | undefined;

function fadeTo(to: number, ms: number, done?: () => void): void {
  cancelFade();
  if (audio) cancelFade = fadeVolume(audio, to, ms, done);
}

export function bobPlaying(): boolean {
  return audio !== null;
}

export function startBob(src: string, volume = 0.8): void {
  if (audio) return;
  const a = new Audio(src);
  audio = a;
  target = volume;
  a.volume = 0;
  a.loop = false;
  release = duckMusic();
  fadingOut = false;
  // aan het eind: wegfaden, dan opnieuw beginnen en infaden
  a.addEventListener('timeupdate', () => {
    if (fadingOut || !isFinite(a.duration)) return;
    const left = (a.duration - a.currentTime) * 1000;
    if (left < END_FADE_MS) {
      fadingOut = true;
      fadeTo(0, Math.max(200, left - 50));
    }
  });
  a.addEventListener('ended', () => {
    if (audio !== a) return;
    a.currentTime = 0;
    a.volume = 0;
    a.play().then(() => {
      fadingOut = false;
      fadeTo(target, IN_FADE_MS);
    }).catch(() => undefined);
  });
  startT = window.setTimeout(() => {
    a.play().then(() => fadeTo(target, IN_FADE_MS)).catch(() => {
      release?.();
      release = null;
    });
  }, audioHeldMs());
}

/** Volume (0-1) vloeiend aanpassen; geldt ook voor de volgende herhaling. */
export function setBobLevel(volume: number, ms = 1500): void {
  target = volume;
  if (audio && !fadingOut) fadeTo(volume, ms);
}

export function stopBob(ms = 1200): void {
  if (!audio) return;
  const a = audio;
  const rel = release;
  audio = null;
  release = null;
  clearTimeout(startT);
  cancelFade();
  cancelFade = fadeVolume(a, 0, ms, () => a.pause());
  window.setTimeout(() => rel?.(), ms);
}
