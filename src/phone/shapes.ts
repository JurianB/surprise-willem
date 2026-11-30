// Willekeurige vormen voor de schuren-minigame op de telefoon: alleen wat binnen de vorm valt telt mee.
// Alle paden staan in een vakje van 100×100.

const star = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 20 : 48;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(1)} ${(53 + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
})();

export const SHAPES: Array<{ name: string; d: string }> = [
  { name: 'hart', d: 'M50 92 C8 62 4 34 24 19 C38 9 48 17 50 29 C52 17 62 9 76 19 C96 34 92 62 50 92 Z' },
  { name: 'ster', d: star },
  { name: 'cirkel', d: 'M50 5 A45 45 0 1 1 49.99 5 Z' },
  { name: 'driehoek', d: 'M50 6 L95 92 L5 92 Z' },
  { name: 'ruit', d: 'M50 3 L97 50 L50 97 L3 50 Z' },
  { name: 'plus', d: 'M34 5 H66 V34 H95 V66 H66 V95 H34 V66 H5 V34 H34 Z' },
  { name: 'bliksem', d: 'M60 3 L16 56 H43 L33 97 L84 38 H56 Z' },
  { name: 'huisje', d: 'M50 5 L96 46 H82 V94 H18 V46 H4 Z' },
  { name: 'maan', d: 'M66 6 A46 46 0 1 0 94 68 A38 38 0 1 1 66 6 Z' },
];

let paths: Path2D[] | null = null;
let probe: CanvasRenderingContext2D | null = null;
const pathOf = (i: number): Path2D => {
  paths ??= SHAPES.map((s) => new Path2D(s.d));
  return paths[i % SHAPES.length];
};

/** Schaal en verschuiving zodat de vorm gecentreerd in een w×h-vlak past. */
function fit(w: number, h: number) {
  const k = (Math.min(w, h) / 100) * 0.94;
  return { k, ox: (w - 100 * k) / 2, oy: (h - 100 * k) / 2 };
}

export function randomShape(not = -1): number {
  let i = Math.floor(Math.random() * SHAPES.length);
  if (i === not) i = (i + 1) % SHAPES.length;
  return i;
}

/** Welke rastervakjes (cols×rows) vallen binnen de vorm? */
export function buildMask(shape: number, w: number, h: number, cols: number, rows: number): boolean[] {
  probe ??= document.createElement('canvas').getContext('2d');
  const { k, ox, oy } = fit(w, h);
  const p = pathOf(shape);
  const m = new Array<boolean>(cols * rows).fill(false);
  if (!probe) return m.fill(true);
  for (let cy = 0; cy < rows; cy++)
    for (let cx = 0; cx < cols; cx++) {
      const x = (((cx + 0.5) / cols) * w - ox) / k;
      const y = (((cy + 0.5) / rows) * h - oy) / k;
      m[cy * cols + cx] = probe.isPointInPath(p, x, y);
    }
  return m;
}

/** Donker alles buiten de vorm en teken een stippellijn eromheen. */
export function drawShapeOverlay(c: HTMLCanvasElement, shape: number): void {
  const ctx = c.getContext('2d');
  if (!ctx) return;
  const { k, ox, oy } = fit(c.width, c.height);
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(30,14,50,.82)';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.save();
  ctx.setTransform(k, 0, 0, k, ox, oy);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fill(pathOf(shape));
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.5 / k;
  ctx.setLineDash([5 / k, 4 / k]);
  ctx.stroke(pathOf(shape));
  ctx.restore();
}

/** Beperk het tekenen op `ctx` tot de binnenkant van de vorm. Aanroepen tussen ctx.save() en ctx.restore(). */
export function clipToShape(ctx: CanvasRenderingContext2D, shape: number, w: number, h: number): void {
  const { k, ox, oy } = fit(w, h);
  ctx.setTransform(k, 0, 0, k, ox, oy);
  ctx.clip(pathOf(shape));
  ctx.setTransform(1, 0, 0, 1, 0, 0); // clip blijft, tekenen weer in gewone pixels
}
