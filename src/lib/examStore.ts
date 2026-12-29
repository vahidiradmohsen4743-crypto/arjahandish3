import type { ExamKind, Term } from '../types';

export interface StoredExam {
  id: string;
  title: string;
  subjectId: string;
  classId: string;
  kind: ExamKind;
  term: Term;
  note: string;
  uploaderId: string;
  uploaderName: string;
  date: string;
  fileName: string;
  size: number;
  mime: string;
  blob: Blob;
}

const DB_NAME = 'arja-andish-exams';
const STORE = 'files';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('indexeddb-unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('indexeddb-open-failed'));
  });
}

export async function loadStoredExams(): Promise<StoredExam[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => {
      const items = (request.result as StoredExam[]).sort(
        (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
      );
      resolve(items);
    };
    request.onerror = () => reject(request.error ?? new Error('indexeddb-read-failed'));
  });
}

export async function storeExam(item: StoredExam): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('indexeddb-write-failed'));
    tx.onabort = () => reject(tx.error ?? new Error('indexeddb-write-aborted'));
  });
}

export async function removeStoredExam(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('indexeddb-delete-failed'));
    tx.onabort = () => reject(tx.error ?? new Error('indexeddb-delete-aborted'));
  });
}
