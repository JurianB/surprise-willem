import { PLAN, type Act } from './plan';

// Aanpassingen uit de bewerk-modus: per onderdeel een patch bovenop plan.ts (opgeslagen in config/show.json).
export type Overrides = Record<string, Record<string, unknown>>;

export function mergePlan(o: Overrides, orderIn?: string[], hidden: string[] = []): Act[] {
  // een opgeslagen volgorde uit een oud draaiboek (andere onderdelen) negeren we
  const known = new Set(PLAN.map((a) => a.id));
  const order = orderIn && orderIn.every((id) => known.has(id)) ? orderIn : undefined;
  const merged = PLAN.map((a) => {
    const patch = o[a.id];
    if (!patch) return a;
    const m = { ...a, ...patch } as Act & { gift?: unknown };
    if (m.gift === null) delete m.gift; // null = cadeau-moment uitgezet
    return m as Act;
  });
  const rank = (id: string): number => {
    const i = order ? order.indexOf(id) : -1;
    return i < 0 ? 1000 + PLAN.findIndex((a) => a.id === id) : i;
  };
  // paginanummer volgt de volgorde in de show
  return merged
    .filter((a) => !hidden.includes(a.id))
    .sort((x, y) => rank(x.id) - rank(y.id))
    .map((a, i) => ({ ...a, nr: i + 1 }) as Act);
}
