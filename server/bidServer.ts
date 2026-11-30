import type { IncomingMessage, ServerResponse } from 'node:http';
import { networkInterfaces } from 'node:os';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve as resolvePath } from 'node:path';
import type { Plugin } from 'vite';

// Kleine Vite-plugin: laat telefoons (via wifi) meebieden op de veiling die op de laptop draait.
//   GET  /api/events  -> Server-Sent Events (host krijgt biedingen, telefoons krijgen de veilingstand)
//   POST /api/state   -> host publiceert de huidige stand
//   POST /api/act     -> telefoon stuurt antwoord/stem/tik/regel tijdens de show
//   POST /api/presence-> telefoon meldt wat hij doet (naam typen, selfie maken, ...)
//   POST /api/join    -> telefoon meldt zich aan met naam + selfie (verplicht)
//   POST /api/bid     -> telefoon stuurt een bod
//   GET  /api/info    -> LAN-adressen voor de QR-code

interface Client {
  res: ServerResponse;
  role: string;
  id?: string;
}

function lanIps(): string[] {
  const out: string[] = [];
  for (const list of Object.values(networkInterfaces())) {
    for (const i of list ?? []) {
      if (i.family === 'IPv4' && !i.internal) out.push(i.address);
    }
  }
  const score = (ip: string) => (ip.startsWith('192.168.') ? 2 : ip.startsWith('10.') ? 1 : 0);
  return out.sort((a, b) => score(b) - score(a));
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (d: Buffer) => {
      body += d.toString();
      if (body.length > 200_000) req.destroy();
    });
    req.on('end', () => resolve(body));
    req.on('error', () => resolve(''));
  });
}

/** Alle API-logica, los van Vite, zodat hij ook op een gewone Node-server (Render) kan draaien. */
export function createApiHandler() {
  // Wachtwoord voor het host-scherm (de tv). Leeg = geen wachtwoord (lokaal ontwikkelen).
  const PASSWORD = process.env.HOST_PASSWORD ?? '';
  const token = PASSWORD ? createHmac('sha256', PASSWORD).update('willem-host-v1').digest('hex') : '';
  const COOKIE = 'willem_host';
  const readCookie = (req: IncomingMessage) => {
    const m = /(?:^|;\s*)willem_host=([a-f0-9]+)/.exec(req.headers.cookie ?? '');
    return m ? m[1] : '';
  };
  const isHost = (req: IncomingMessage) => {
    if (!PASSWORD) return true;
    const c = readCookie(req);
    return c.length === token.length && timingSafeEqual(Buffer.from(c), Buffer.from(token));
  };
  const loginFails = new Map<string, { n: number; until: number }>();
  const clients = new Set<Client>();
  const lastBidByName = new Map<string, number>();
  const photos = new Map<string, string>(); // selfie per naam (kleine JPEG data-URL)
  // wat elke telefoon op dit moment doet (naam typen, selfie maken, klaar…)
  const presence = new Map<string, { name: string; status: string }>();
  const STATUSES = new Set(['verbonden', 'naam', 'selfie', 'bijna', 'klaar']);
  // is de browser-tab actief? (telefoon meldt dit bij minimaliseren/terugkomen en stuurt elke 10 s een hartslag)
  const tabState = new Map<string, { away: boolean; at: number }>();
  let lastState: unknown = { phase: 'idle' };

  const send = (c: Client, data: unknown) => {
    c.res.write(`data: ${JSON.stringify(data)}\n\n`);
  };
  const broadcast = (data: unknown, role?: string) => {
    for (const c of clients) if (!role || c.role === role) send(c, data);
  };
  const phoneCount = () => [...clients].filter((c) => c.role === 'phone').length;
  // alle verbonden telefoons met hun status (ontdubbeld op telefoon-id)
  const players = () => {
    const seen = new Map<string, { id: string; name: string; status: string; photo?: string; away: boolean }>();
    for (const c of clients) {
      if (c.role !== 'phone' || !c.id || seen.has(c.id)) continue;
      const p = presence.get(c.id) ?? { name: '', status: 'verbonden' };
      seen.set(c.id, {
        id: c.id,
        name: p.name,
        status: p.status,
        photo: p.status === 'klaar' ? photos.get(p.name.toLowerCase()) : undefined,
        away: (() => {
          const t = tabState.get(c.id);
          return t ? t.away || Date.now() - t.at > 30_000 : false;
        })(),
      });
    }
    return [...seen.values()];
  };
  const announce = () => {
    broadcast({ type: 'count', phones: phoneCount() });
    broadcast({ type: 'players', players: players() }, 'host');
  };

  const heartbeat = setInterval(() => {
    for (const c of clients) c.res.write(':hb\n\n');
  }, 15_000);
  heartbeat.unref();
  const awayCheck = setInterval(announce, 5_000); // zo verschijnt ook een telefoon die stil valt (iOS pauzeert tabs)
  awayCheck.unref();

  const handler = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const path = url.pathname;

    if (req.method === 'GET' && path === '/events') {
      const role = url.searchParams.get('role') ?? 'phone';
      if (role === 'host' && !isHost(req)) {
        res.statusCode = 401;
        res.end();
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(':ok\n\n');
      const rawId = (url.searchParams.get('id') ?? '').slice(0, 40);
      const client: Client = { res, role, id: rawId || undefined };
      clients.add(client);
      send(client, { type: 'state', state: lastState });
      announce();
      req.on('close', () => {
        clients.delete(client);
        if (client.id && ![...clients].some((c) => c.id === client.id)) {
          presence.delete(client.id);
          tabState.delete(client.id);
        }
        announce();
      });
      return;
    }

    // wachtwoord-login voor het host-scherm
    if (path === '/auth' && req.method === 'GET') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ required: !!PASSWORD, ok: isHost(req) }));
      return;
    }
    if (path === '/login' && req.method === 'POST') {
      const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0].trim();
      const f = loginFails.get(ip);
      if (f && f.n >= 8 && Date.now() < f.until) {
        res.statusCode = 429;
        res.end();
        return;
      }
      try {
        const b = JSON.parse(await readBody(req)) as { password?: unknown };
        const given = createHmac('sha256', 'cmp').update(String(b.password ?? '')).digest();
        const want = createHmac('sha256', 'cmp').update(PASSWORD).digest();
        if (PASSWORD && timingSafeEqual(given, want)) {
          loginFails.delete(ip);
          const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
          res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`);
          res.statusCode = 204;
        } else {
          loginFails.set(ip, { n: (f?.n ?? 0) + 1, until: Date.now() + 5 * 60_000 });
          res.statusCode = 401;
        }
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }
    // alles hieronder dat de show bestuurt (state, config schrijven, iTunes) is alleen voor de host
    if (!isHost(req) && ((req.method === 'POST' && (path === '/state' || path === '/config')) || path === '/itunes')) {
      res.statusCode = 401;
      res.end();
      return;
    }

    // show-config: teksten, instellingen en posities uit de bewerk-modus, bewaard in het project zelf (config/show.json)
    if (path === '/config') {
      const file = resolvePath(process.cwd(), 'config', 'show.json');
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      if (req.method === 'GET') {
        try {
          res.end(readFileSync(file, 'utf8'));
        } catch {
          res.end('{}');
        }
        return;
      }
      if (req.method === 'POST') {
        const ra = req.socket.remoteAddress ?? '';
        if (!PASSWORD && !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ra)) {
          res.statusCode = 403; // alleen de laptop zelf mag de config schrijven
          res.end('{}');
          return;
        }
        try {
          const parsed = JSON.parse(await readBody(req)) as unknown;
          if (typeof parsed !== 'object' || parsed === null) throw new Error('config');
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file + '.tmp', JSON.stringify(parsed, null, 2) + '\n');
          renameSync(file + '.tmp', file);
          res.statusCode = 204;
        } catch {
          res.statusCode = 400;
        }
        res.end();
        return;
      }
    }

    // iTunes Search API (30 sec. previews); via de server om CORS te omzeilen
    if (req.method === 'GET' && path === '/itunes') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      try {
        const term = new URL(req.url ?? '', 'http://x').searchParams.get('term') ?? '';
        if (!term.trim() || term.length > 120) throw new Error('term');
        const r = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=8&country=nl&term=${encodeURIComponent(term)}`);
        res.end(await r.text());
      } catch {
        res.end('{"resultCount":0,"results":[]}');
      }
      return;
    }

    if (req.method === 'GET' && path === '/info') {
      const addr = (req.socket.localPort ?? 5173) as number;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ ips: lanIps(), port: addr }));
      return;
    }

    if (req.method === 'POST' && path === '/state') {
      try {
        lastState = JSON.parse(await readBody(req));
        broadcast({ type: 'state', state: lastState });
        res.statusCode = 204;
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }

    // antwoorden/stemmen/tikken/strafregels van telefoons tijdens de show -> naar de tv
    if (req.method === 'POST' && path === '/act') {
      try {
        const raw = await readBody(req);
        const b = JSON.parse(raw) as { name?: unknown; id?: unknown; payload?: unknown };
        const name = String(b.name ?? '').trim().slice(0, 10);
        const id = String(b.id ?? '').slice(0, 40);
        if (raw.length > 2000 || !name || !id) {
          res.statusCode = 400;
        } else if (!photos.has(name.toLowerCase())) {
          res.statusCode = 403; // alleen aangemelde spelers (met selfie)
        } else {
          broadcast({ type: 'act', name, id, payload: b.payload }, 'host');
          res.statusCode = 204;
        }
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }

    if (req.method === 'POST' && path === '/away') {
      try {
        const b = JSON.parse(await readBody(req)) as { id?: unknown; away?: unknown };
        const id = String(b.id ?? '').slice(0, 40);
        if (!id) throw new Error('id');
        tabState.set(id, { away: b.away === true, at: Date.now() });
        announce();
        res.statusCode = 204;
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }

    if (req.method === 'POST' && path === '/presence') {
      try {
        const b = JSON.parse(await readBody(req)) as { id?: unknown; name?: unknown; status?: unknown };
        const id = String(b.id ?? '').slice(0, 40);
        const status = String(b.status ?? '');
        if (!id || !STATUSES.has(status) || status === 'klaar') {
          res.statusCode = 400; // 'klaar' kan alleen via /join (met selfie)
        } else {
          presence.set(id, { name: String(b.name ?? '').trim().slice(0, 10), status });
          announce();
          res.statusCode = 204;
        }
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }

    if (req.method === 'POST' && path === '/join') {
      try {
        const b = JSON.parse(await readBody(req)) as { name?: unknown; photo?: unknown; id?: unknown };
        const name = String(b.name ?? '').trim().slice(0, 10);
        const photo = String(b.photo ?? '');
        const id = String(b.id ?? '').slice(0, 40);
        // selfie is optioneel: leeg mag, anders moet het een kleine afbeelding zijn
        if (name.length < 2 || (photo !== '' && !photo.startsWith('data:image/')) || photo.length > 150_000) {
          res.statusCode = 400;
        } else {
          photos.set(name.toLowerCase(), photo);
          if (id) presence.set(id, { name, status: 'klaar' });
          announce();
          res.statusCode = 204;
        }
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }

    if (req.method === 'POST' && path === '/bid') {
      try {
        const b = JSON.parse(await readBody(req)) as { name?: unknown; amount?: unknown };
        const name = String(b.name ?? '').trim().slice(0, 10);
        const amount = Number(b.amount);
        const now = Date.now();
        if (!name || !Number.isFinite(amount) || amount <= 0) {
          res.statusCode = 400;
        } else if (!photos.has(name.toLowerCase())) {
          res.statusCode = 403; // zonder selfie geen bod
        } else if (now - (lastBidByName.get(name.toLowerCase()) ?? 0) < 1200) {
          res.statusCode = 429; // niet spammen
        } else {
          lastBidByName.set(name.toLowerCase(), now);
          broadcast({ type: 'bid', name, amount: Math.round(amount), photo: photos.get(name.toLowerCase()) }, 'host');
          res.statusCode = 204;
        }
      } catch {
        res.statusCode = 400;
      }
      res.end();
      return;
    }

    next();
  };

  return handler;
}

export default function bidServer(): Plugin {
  const handler = createApiHandler();
  return {
    name: 'willem-bid-server',
    configureServer(server) {
      server.middlewares.use('/api', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api', handler);
    },
  };
}
