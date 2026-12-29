import type { Role } from '../types';

export interface LoginRecord {
  id: string;
  name: string;
  username: string;
  role: Role;
  ip: string;
  at: string;
}

const LOG_KEY = 'arja-andish-logins-v1';
const MAX_RECORDS = 200;

export function readLoginLog(): LoginRecord[] {
  try {
    const raw = window.localStorage.getItem(LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LoginRecord =>
        !!item &&
        typeof item === 'object' &&
        typeof (item as LoginRecord).id === 'string' &&
        typeof (item as LoginRecord).at === 'string',
    );
  } catch {
    return [];
  }
}

export function appendLoginLog(entry: LoginRecord): LoginRecord[] {
  const next = [entry, ...readLoginLog()].slice(0, MAX_RECORDS);
  try {
    window.localStorage.setItem(LOG_KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: keep the entry for the current tab only.
  }
  return next;
}

async function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { signal: controller.signal, cache: 'no-store' });
  } finally {
    window.clearTimeout(timer);
  }
}

/** IP بازدیدکننده را از trace خود Cloudflare می‌خواند و در نبود آن از سرویس ipify استفاده می‌کند */
export async function fetchClientIp(): Promise<string> {
  try {
    const res = await fetchWithTimeout('/cdn-cgi/trace', 2500);
    if (res.ok) {
      const text = await res.text();
      const match = text.match(/^ip=([^\n]+)$/m);
      const ip = match?.[1]?.trim();
      if (ip && ip !== 'unknown') return ip;
    }
  } catch {
    // Local preview has no Cloudflare trace endpoint.
  }
  try {
    const res = await fetchWithTimeout('https://api.ipify.org?format=json', 2500);
    if (res.ok) {
      const data = (await res.json()) as { ip?: string };
      if (data.ip) return data.ip;
    }
  } catch {
    // No internet access.
  }
  return 'نامشخص';
}
