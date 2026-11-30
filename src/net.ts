// Client-kant van de "bied mee met je telefoon"-functie (praat met server/bidServer.ts).

export type ActKind = 'wait' | 'quiz' | 'vote' | 'tap' | 'text' | 'gift' | 'rub' | 'squash' | 'song' | 'winners';

/** Wat een telefoon te zien krijgt tijdens een onderdeel van de show. */
export interface ActPublic {
  id: string;
  kind: ActKind;
  title: string;
  question?: string;
  options?: string[];
  teams?: string[];
  /** Teamspel: welk team (index in `teams`) elke speler zit (naam in kleine letters). */
  teamOf?: Record<string, number>;
  /** Korte teamintroductie vóór het spel: telefoons tonen alleen in welk team je zit. */
  teamIntro?: boolean;
  /** Milliseconden die nog resteren op het moment dat deze status is verstuurd. */
  endsIn?: number;
  /** Quiz: index van het juiste antwoord, pas ingevuld bij de onthulling. */
  correct?: number;
  /** Antwoorden zijn gesloten (onthulling/uitslag). */
  locked?: boolean;
  text?: string;
  maxLines?: number;
  /** Liedje raden: meerdere vragen onder elkaar (titel, artiest). Antwoord: { g, i }. */
  questions?: Array<{ q: string; options: string[] }>;
  corrects?: number[];
  /** Slotpagina: beste meespelers en de punten van iedereen (naam → punten, aflopend). */
  winners?: Array<{ name: string; photo?: string }>;
  ranking?: Array<[string, number]>;
}

export interface ActMessage {
  name: string;
  id: string;
  payload: unknown;
}

export interface PublicState {
  phase: 'idle' | 'auction' | 'result' | 'poem' | 'act';
  act?: ActPublic;
  item?: { naam: string; emoji: string };
  vraag?: number;
  highest?: number;
  highestName?: string;
  stepMax?: number;
  secondsLeft?: number;
  totalSeconds?: number;
  maxBids?: number;
  /** Aantal gedane biedingen per naam (kleine letters) bij deze advertentie. */
  used?: Record<string, number>;
  text?: string;
  page?: number;
  /** Tijdstip waarop de tv naar de homepage terugging: telefoons wissen dan hun score. */
  resetAt?: number;
  /** Winnaar van de veiling: foto (of emoji) en bedrag, voor op alle telefoons. */
  winner?: { name: string; photo?: string; emoji?: string; amount: number };
}

export interface IncomingBid {
  name: string;
  amount: number;
  photo?: string;
}

export type PlayerStatus = 'verbonden' | 'naam' | 'selfie' | 'bijna' | 'klaar';

export interface Player {
  id: string;
  name: string;
  photo?: string;
  status: PlayerStatus;
  /** Browser-tab van de telefoon is niet actief (geminimaliseerd of andere app). */
  away?: boolean;
}

type Listener<T> = (v: T) => void;

let es: EventSource | null = null;
const bidListeners = new Set<Listener<IncomingBid>>();
const countListeners = new Set<Listener<number>>();
const stateListeners = new Set<Listener<PublicState>>();
const playerListeners = new Set<Listener<Player[]>>();
const actListeners = new Set<Listener<ActMessage>>();
let lastPlayers: Player[] = [];
let lastCount = 0;

export function connect(role: 'host' | 'phone', id?: string): void {
  if (es || typeof EventSource === 'undefined') return;
  es = new EventSource(`/api/events?role=${role}${id ? `&id=${encodeURIComponent(id)}` : ''}`);
  es.onmessage = (ev: MessageEvent<string>) => {
    try {
      const m = JSON.parse(ev.data) as
        | { type: 'bid'; name: string; amount: number; photo?: string }
        | { type: 'count'; phones: number }
        | { type: 'state'; state: PublicState }
        | { type: 'players'; players: Player[] }
        | { type: 'act'; name: string; id: string; payload: unknown };
      if (m.type === 'act') actListeners.forEach((f) => f({ name: m.name, id: m.id, payload: m.payload }));
      else if (m.type === 'bid') bidListeners.forEach((f) => f({ name: m.name, amount: m.amount, photo: m.photo }));
      else if (m.type === 'count') {
        lastCount = m.phones;
        countListeners.forEach((f) => f(m.phones));
      } else if (m.type === 'players') {
        lastPlayers = m.players;
        playerListeners.forEach((f) => f(m.players));
      } else if (m.type === 'state') stateListeners.forEach((f) => f(m.state));
    } catch {
      /* negeren */
    }
  };
}

export function onBid(cb: Listener<IncomingBid>): () => void {
  bidListeners.add(cb);
  return () => {
    bidListeners.delete(cb);
  };
}

export function onCount(cb: Listener<number>): () => void {
  countListeners.add(cb);
  cb(lastCount);
  return () => {
    countListeners.delete(cb);
  };
}

export function onAct(cb: Listener<ActMessage>): () => void {
  actListeners.add(cb);
  return () => {
    actListeners.delete(cb);
  };
}

export function onPlayers(cb: Listener<Player[]>): () => void {
  playerListeners.add(cb);
  cb(lastPlayers);
  return () => {
    playerListeners.delete(cb);
  };
}

export function onState(cb: Listener<PublicState>): () => void {
  stateListeners.add(cb);
  return () => {
    stateListeners.delete(cb);
  };
}

let resetStamp: number | undefined;
/** Nieuwe ronde/terug naar het begin: alle volgende statussen dragen een nieuw stempel, zodat telefoons hun score wissen. */
export function markReset(): void {
  resetStamp = Date.now();
}

export function postState(state: PublicState): void {
  if (resetStamp && !state.resetAt) state = { ...state, resetAt: resetStamp };
  fetch('/api/state', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(state),
  }).catch(() => {
    /* geen server: het spel werkt gewoon met alleen NPC-bieders */
  });
}

/** Meld of de tab van deze telefoon actief is (ook als hartslag: stil = weg). */
export function postAway(id: string, away: boolean): void {
  fetch('/api/away', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, away }),
    keepalive: true,
  }).catch(() => {
    /* negeren */
  });
}

/** Meld je aan met naam + selfie. De server onthoudt de foto bij je naam. */
export function postPresence(id: string, name: string, status: PlayerStatus): void {
  fetch('/api/presence', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, name, status }),
  }).catch(() => {
    /* negeren */
  });
}

export async function sendJoin(name: string, photo: string, id?: string): Promise<boolean> {
  try {
    const r = await fetch('/api/join', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, photo, id }),
    });
    return r.ok;
  } catch {
    return false;
  }
}

async function postBid(name: string, amount: number): Promise<number> {
  try {
    const r = await fetch('/api/bid', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, amount }),
    });
    return r.status;
  } catch {
    return 0;
  }
}

/** Bod versturen. Kent de server je selfie niet (meer), dan sturen we die eerst opnieuw mee. */
export async function sendBid(name: string, amount: number, photo?: string, id?: string): Promise<boolean> {
  let st = await postBid(name, amount);
  if (st === 403 && photo) {
    if (await sendJoin(name, photo, id)) st = await postBid(name, amount);
  }
  return st >= 200 && st < 300;
}

async function postAct(name: string, id: string, payload: unknown): Promise<number> {
  try {
    const r = await fetch('/api/act', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, id, payload }),
    });
    return r.status;
  } catch {
    return 0;
  }
}

/** Antwoord/stem/tik/regel van een telefoon naar de tv. Kent de server je selfie niet meer, dan eerst opnieuw aanmelden. */
export async function sendAct(name: string, id: string, payload: unknown, photo?: string, myId?: string): Promise<boolean> {
  let st = await postAct(name, id, payload);
  if (st === 403 && photo) {
    if (await sendJoin(name, photo, myId)) st = await postAct(name, id, payload);
  }
  return st >= 200 && st < 300;
}

let joinUrlCache: string | null | undefined;

/** Het adres dat in de QR-code komt: het wifi-IP van deze laptop. */
export async function getJoinUrl(): Promise<string | null> {
  if (joinUrlCache !== undefined) return joinUrlCache;
  const { hostname, port, origin } = window.location;
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    joinUrlCache = `${origin}/?bied=1`;
    return joinUrlCache;
  }
  try {
    const r = await fetch('/api/info');
    const info = (await r.json()) as { ips: string[]; port: number };
    joinUrlCache = info.ips.length ? `http://${info.ips[0]}:${port || info.port}/?bied=1` : null;
  } catch {
    joinUrlCache = null;
  }
  return joinUrlCache;
}
