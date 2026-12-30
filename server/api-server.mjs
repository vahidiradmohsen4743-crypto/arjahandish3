// Standalone API server for the Arja Andish 3 website.
//
// It exposes the same endpoints as the Cloudflare Pages Functions handler in
// `functions/api/[[route]].ts` (one source of truth) so the API can run as its
// own process on any host with Node 22.18+ (type stripping is used to load the
// TypeScript handler directly).
//
// Environment:
//   PORT               port to listen on (default 3001)
//   GITHUB_TOKEN       token with access to the storage repo
//   GITHUB_REPO        "owner/name" of the storage repo
//   STORAGE_BRANCH     branch that holds the JSON data (default "storage-data")
//   JWT_SECRET         secret used to sign session tokens (falls back to GITHUB_TOKEN)
//   ALLOWED_ORIGINS    comma-separated list of browser origins allowed to call the
//                      API. Unset or "*" reflects any origin. Same-origin requests
//                      are always allowed.
//
// Run: npm run api

import http from 'node:http';

const { onRequest } = await import(
  new URL('../functions/api/[[route]].ts', import.meta.url).href
);

const PORT = Number(process.env.PORT || 3001);
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((item) => item.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const CORS_METHODS = 'GET,POST,DELETE,OPTIONS';
const CORS_HEADERS = 'Content-Type, X-Arja-Client, Authorization';

function resolveOrigin(host, originHeader) {
  if (!originHeader) return null;
  if (ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes('*')) return originHeader;
  if (ALLOWED_ORIGINS.includes(originHeader)) return originHeader;
  try {
    if (new URL(originHeader).host === host) return originHeader;
  } catch {
    // Not a valid origin; treat as not allowed.
  }
  return null;
}

function applyCorsHeaders(res, allowedOrigin) {
  if (!allowedOrigin) return;
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', CORS_METHODS);
  res.setHeader('Access-Control-Allow-Headers', CORS_HEADERS);
  res.setHeader('Access-Control-Max-Age', '600');
}

function sendJson(res, status, data) {
  const body = Buffer.from(JSON.stringify(data));
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', body.length);
  res.end(body);
}

async function handleRequest(req, res) {
  const requestUrl = req.url || '/';
  const method = (req.method || 'GET').toUpperCase();
  const host = String(req.headers.host || 'localhost');
  const publicOrigin = `https://${host}`;
  const allowedOrigin = resolveOrigin(host, req.headers.origin);
  applyCorsHeaders(res, allowedOrigin);

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const pathname = requestUrl.split('?')[0];
  if (method === 'GET' && (pathname === '/health' || pathname === '/api/health')) {
    sendJson(res, 200, {
      ok: true,
      service: 'arja-andish-3-api',
      configured: Boolean(
        process.env.GITHUB_TOKEN && process.env.GITHUB_REPO && process.env.STORAGE_BRANCH,
      ),
    });
    return;
  }

  if (!pathname.startsWith('/api/') && pathname !== '/api') {
    sendJson(res, 404, { ok: false, error: 'not-found' });
    return;
  }

  // A browser request from an origin that is not allowed gets no CORS headers,
  // and writes are rejected below by the handler's own origin check.
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((item) => headers.append(key, item));
    else headers.set(key, value);
  }

  const request = new Request(`${publicOrigin}${requestUrl}`, {
    method,
    headers,
    body: method === 'GET' || method === 'HEAD' ? undefined : body,
  });

  const env = {
    GITHUB_TOKEN: process.env.GITHUB_TOKEN,
    GITHUB_REPO: process.env.GITHUB_REPO,
    STORAGE_BRANCH: process.env.STORAGE_BRANCH || 'storage-data',
    JWT_SECRET: process.env.JWT_SECRET,
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
  };

  const response = await onRequest({ request, env });

  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === 'set-cookie') return;
    res.setHeader(key, value);
  });
  const cookies = response.headers.getSetCookie?.() ?? [];
  if (cookies.length) res.setHeader('set-cookie', cookies);

  res.end(Buffer.from(await response.arrayBuffer()));
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  try {
    await handleRequest(req, res);
  } catch (error) {
    console.error('api request failed', req.method, req.url, error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify({ ok: false, error: 'server-error' }));
  } finally {
    if (process.env.API_LOG !== '0') {
      console.log(`${req.method} ${req.url} -> ${res.statusCode} (${Date.now() - started} ms)`);
    }
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`api server listening on 0.0.0.0:${PORT}`);
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPO || !process.env.STORAGE_BRANCH) {
    console.warn(
      'warning: GITHUB_TOKEN, GITHUB_REPO and STORAGE_BRANCH must be set, otherwise API calls fail with not-configured',
    );
  }
});
