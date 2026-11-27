import confetti from 'canvas-confetti';
import { sfx } from './sound';

const colors = ['#d0201f', '#f5b82e', '#ffffff', '#1c2b5a', '#2fa84f'];

// Eigen canvas + web worker: confetti blokkeert zo de hoofdthread niet.
let fire: ReturnType<typeof confetti.create> | null = null;
function getFire(): ReturnType<typeof confetti.create> {
  if (fire) return fire;
  const c = document.createElement('canvas');
  Object.assign(c.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '300',
  });
  document.body.appendChild(c);
  fire = confetti.create(c, { resize: true, useWorker: true });
  return fire;
}

export function burst(x = 0.5, y = 0.6): void {
  void getFire()({ particleCount: 60, spread: 90, startVelocity: 42, ticks: 110, origin: { x, y }, colors });
}

let raining = false;
export function rain(ms = 3000): void {
  if (raining) return;
  raining = true;
  const end = Date.now() + ms;
  const id = window.setInterval(() => {
    if (Date.now() > end) {
      clearInterval(id);
      raining = false;
      return;
    }
    const f = getFire();
    void f({ particleCount: 3, angle: 60, spread: 60, ticks: 110, origin: { x: 0 }, colors });
    void f({ particleCount: 3, angle: 120, spread: 60, ticks: 110, origin: { x: 1 }, colors });
  }, 160);
}

let lastSparkle = 0;
export function sparkleAt(x: number, y: number): void {
  const now = Date.now();
  if (now - lastSparkle < 200) return;
  lastSparkle = now;
  void getFire()({
    particleCount: 8,
    spread: 360,
    startVelocity: 18,
    ticks: 30,
    gravity: 0.6,
    scalar: 0.8,
    shapes: ['star'],
    origin: { x, y },
    colors: ['#ffd24a', '#ffffff', '#ff4a3a', '#66ffff'],
  });
}

export function coins(): void {
  // emoji-vormen werken alleen zonder worker, daarom de standaard-instantie met weinig deeltjes
  const coin = confetti.shapeFromText({ text: '💰', scalar: 3 });
  void confetti({
    particleCount: 12,
    spread: 100,
    startVelocity: 36,
    gravity: 1.1,
    ticks: 110,
    scalar: 3,
    shapes: [coin],
    origin: { x: 0.55, y: 0.55 },
    flat: true,
    zIndex: 300,
  });
}

let fireworking = false;
export function fireworks(ms = 4000, sound = false): void {
  if (fireworking) return;
  fireworking = true;
  const end = Date.now() + ms;
  const id = window.setInterval(() => {
    if (Date.now() > end) {
      clearInterval(id);
      fireworking = false;
      return;
    }
    if (sound) sfx.boom();
    void getFire()({
      particleCount: 36,
      startVelocity: 28,
      spread: 360,
      ticks: 70,
      gravity: 0.8,
      shapes: ['star', 'circle'],
      origin: { x: Math.random() * 0.8 + 0.1, y: Math.random() * 0.4 + 0.1 },
      colors,
    });
  }, 800);
}
