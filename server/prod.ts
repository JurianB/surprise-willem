import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { createApiHandler } from './bidServer';

// Productie-server (o.a. Render): serveert de gebouwde app uit dist/ en de API onder /api.
const DIST = resolve(process.cwd(), 'dist');
const PORT = Number(process.env.PORT) || 5174;
const api = createApiHandler();

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (url.pathname === '/healthz') {
    res.end('ok');
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    req.url = req.url!.slice(4);
    void api(req, res, () => {
      res.statusCode = 404;
      res.end();
    });
    return;
  }
  let p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  let file = join(DIST, p);
  if (!file.startsWith(DIST) || !existsSync(file) || statSync(file).isDirectory()) file = join(DIST, 'index.html');
  res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
  if (file.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
  createReadStream(file).pipe(res);
}).listen(PORT, '0.0.0.0', () => console.log(`Willems Surprise draait op poort ${PORT}`));
