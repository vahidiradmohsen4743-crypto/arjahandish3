/**
 * Base URL of the API server.
 *
 * Empty by default: requests go to the same origin (`/api/...`), which works on
 * Cloudflare Pages and with the Vite dev proxy. Set `VITE_API_BASE` at build
 * time (for example `https://api.example.ir`) when the API runs on its own
 * server (`server/api-server.mjs`).
 */
const rawBase = (import.meta.env.VITE_API_BASE ?? '').trim().replace(/\/+$/, '');

export const API_BASE = rawBase;

export function apiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}
