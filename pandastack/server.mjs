// Static server for the Arja Andish 3 site on a PandaStack sandbox.
// It serves the built `dist` folder with SPA fallback.
// The API runs as a separate process: see `server/api-server.mjs` (port 3001).

import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'dist');
const PORT = Number(process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

async function handleStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    pathname = '/';
  }
  if (pathname === '/') pathname = '/index.html';

  let file = path.join(ROOT, path.normalize(pathname));
  if (!file.startsWith(ROOT)) {
    res.statusCode = 403;
    res.end('forbidden');
    return;
  }

  let info = null;
  try {
    info = await stat(file);
  } catch {
    info = null;
  }
  if (!info || !info.isFile()) {
    file = path.join(ROOT, 'index.html');
    info = await stat(file);
  }

  const ext = path.extname(file).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.setHeader('Content-Length', info.size);
  if (file.startsWith(path.join(ROOT, 'assets'))) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (ext === '.html') {
    res.setHeader('Cache-Control', 'no-cache');
  }
  createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    await handleStatic(req, res);
  } catch (error) {
    console.error('request failed', error);
    if (!res.headersSent) res.statusCode = 500;
    res.end('server error');
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`site listening on 0.0.0.0:${PORT}`);
});
