import type {
  BlogArticle,
  BlogArticleSummary,
  ExamKind,
  ExamSample,
  MediaItem,
  MediaKind,
  Role,
  Term,
} from '../types';

/** Shared client for the site API (Cloudflare Pages Functions or the standalone server in server/api-server.mjs). */

import { apiUrl } from './api';

const CLIENT_HEADERS = { 'x-arja-client': 'arja-andish-3' };

/** Records carry `/api/files/...` paths; point them at the API server when it is on another origin. */
function withApiSrc<T extends { src?: string }>(item: T): T {
  return item.src ? { ...item, src: apiUrl(item.src) } : item;
}

async function readJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let code = '';
    try {
      code = ((await response.json()) as { error?: string }).error ?? '';
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new Error(code || `http-${response.status}`);
  }
  return (await response.json()) as T;
}

export interface LibrarySnapshot {
  media: MediaItem[];
  exams: ExamSample[];
}

export async function fetchLibrary(): Promise<LibrarySnapshot> {
  const response = await fetch(apiUrl('/api/library'), { cache: 'no-store' });
  const payload = await readJson<Partial<LibrarySnapshot>>(response);
  return {
    media: Array.isArray(payload.media) ? payload.media.map(withApiSrc) : [],
    exams: Array.isArray(payload.exams) ? payload.exams.map(withApiSrc) : [],
  };
}

export async function uploadMedia(input: {
  file: File;
  kind: MediaKind;
  caption: string;
}): Promise<MediaItem> {
  const body = new FormData();
  body.append('file', input.file);
  body.append('kind', input.kind);
  body.append('caption', input.caption);
  const response = await fetch(apiUrl('/api/media'), {
    method: 'POST',
    headers: CLIENT_HEADERS,
    body,
  });
  return withApiSrc(await readJson<MediaItem>(response));
}

export async function deleteMediaItem(id: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/media/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    headers: CLIENT_HEADERS,
  });
  await readJson<{ ok: boolean }>(response);
}

export async function uploadExam(input: {
  file: File;
  title: string;
  subjectId: string;
  classId: string;
  kind: ExamKind;
  term: Term;
  note: string;
  uploaderId: string;
  uploaderName: string;
}): Promise<ExamSample> {
  const body = new FormData();
  body.append('file', input.file);
  body.append('title', input.title);
  body.append('subjectId', input.subjectId);
  body.append('classId', input.classId);
  body.append('kind', input.kind);
  body.append('term', input.term);
  body.append('note', input.note);
  body.append('uploaderId', input.uploaderId);
  body.append('uploaderName', input.uploaderName);
  const response = await fetch(apiUrl('/api/exams'), {
    method: 'POST',
    headers: CLIENT_HEADERS,
    body,
  });
  return withApiSrc(await readJson<ExamSample>(response));
}

export async function deleteExamItem(id: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/exams/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    headers: CLIENT_HEADERS,
  });
  await readJson<{ ok: boolean }>(response);
}

export async function fetchArticles(): Promise<BlogArticleSummary[]> {
  const response = await fetch(apiUrl('/api/articles'), { cache: 'no-store' });
  const payload = await readJson<{ articles?: BlogArticleSummary[] }>(response);
  return Array.isArray(payload.articles) ? payload.articles.map(withApiSrc) : [];
}

export async function fetchArticle(id: string): Promise<BlogArticle> {
  const response = await fetch(apiUrl(`/api/articles/${encodeURIComponent(id)}`), {
    cache: 'no-store',
  });
  return withApiSrc(await readJson<BlogArticle>(response));
}

export async function uploadArticle(input: {
  file: File;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  authorId: string;
  authorName: string;
}): Promise<BlogArticle> {
  const body = new FormData();
  body.append('file', input.file);
  body.append('title', input.title);
  body.append('category', input.category);
  body.append('excerpt', input.excerpt);
  body.append('content', input.content);
  body.append('authorId', input.authorId);
  body.append('authorName', input.authorName);
  const response = await fetch(apiUrl('/api/articles'), {
    method: 'POST',
    headers: CLIENT_HEADERS,
    body,
  });
  return withApiSrc(await readJson<BlogArticle>(response));
}

export async function deleteArticle(id: string): Promise<void> {
  const response = await fetch(apiUrl(`/api/articles/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    headers: CLIENT_HEADERS,
  });
  await readJson<{ ok: boolean }>(response);
}

export async function fetchSchoolData(): Promise<unknown> {
  const response = await fetch(apiUrl('/api/data'), { cache: 'no-store' });
  if (response.status === 404) return null;
  return readJson<unknown>(response);
}

export async function saveSchoolData(data: unknown): Promise<void> {
  const response = await fetch(apiUrl('/api/data'), {
    method: 'POST',
    headers: { ...CLIENT_HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  await readJson<{ ok: boolean }>(response);
}

export interface AccountDirectoryEntry {
  id: string;
  username: string;
  role: Role;
  name: string;
  title: string;
  profileId?: string;
  password: string | null;
}

/** Admin only: every account with its password, decrypted by the server. */
export async function fetchAccountDirectory(): Promise<AccountDirectoryEntry[]> {
  const response = await fetch(apiUrl('/api/accounts'), {
    cache: 'no-store',
    credentials: 'include',
  });
  const payload = await readJson<unknown>(response);
  return Array.isArray(payload) ? (payload as AccountDirectoryEntry[]) : [];
}

/** Admin only: set a new password for any account. */
export async function setAccountPassword(username: string, password: string): Promise<void> {
  const response = await fetch(apiUrl('/api/auth/admin/set-password'), {
    method: 'POST',
    credentials: 'include',
    headers: { ...CLIENT_HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  await readJson<{ ok: boolean }>(response);
}

export async function fetchLoginLog(): Promise<unknown[]> {
  const response = await fetch(apiUrl('/api/loginlog'), { cache: 'no-store' });
  const payload = await readJson<unknown>(response);
  return Array.isArray(payload) ? payload : [];
}

export async function appendCloudLoginLog(entry: unknown): Promise<void> {
  const response = await fetch(apiUrl('/api/loginlog'), {
    method: 'POST',
    headers: { ...CLIENT_HEADERS, 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  await readJson<{ ok: boolean }>(response);
}
