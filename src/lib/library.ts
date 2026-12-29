import type { ExamKind, ExamSample, MediaItem, MediaKind, Term } from '../types';

/** Shared client for the Cloudflare Pages Functions API (GitHub-backed storage). */

const CLIENT_HEADERS = { 'x-arja-client': 'arja-andish-3' };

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
  const response = await fetch('/api/library', { cache: 'no-store' });
  const payload = await readJson<Partial<LibrarySnapshot>>(response);
  return {
    media: Array.isArray(payload.media) ? payload.media : [],
    exams: Array.isArray(payload.exams) ? payload.exams : [],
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
  const response = await fetch('/api/media', {
    method: 'POST',
    headers: CLIENT_HEADERS,
    body,
  });
  return readJson<MediaItem>(response);
}

export async function deleteMediaItem(id: string): Promise<void> {
  const response = await fetch(`/api/media/${encodeURIComponent(id)}`, {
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
  const response = await fetch('/api/exams', {
    method: 'POST',
    headers: CLIENT_HEADERS,
    body,
  });
  return readJson<ExamSample>(response);
}

export async function deleteExamItem(id: string): Promise<void> {
  const response = await fetch(`/api/exams/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: CLIENT_HEADERS,
  });
  await readJson<{ ok: boolean }>(response);
}
