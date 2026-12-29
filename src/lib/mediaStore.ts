import type { MediaKind } from '../types';

export interface StoredMedia {
  id: string;
  kind: MediaKind;
  caption: string;
  date: string;
  name: string;
  size: number;
  mime: string;
  blob: Blob;
}

const DB_NAME = 'arja-andish-media';
const STORE = 'items';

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

export async function loadStoredMedia(): Promise<StoredMedia[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => {
      const items = (request.result as StoredMedia[]).sort((a, b) =>
        b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
      );
      resolve(items);
    };
    request.onerror = () => reject(request.error ?? new Error('indexeddb-read-failed'));
  });
}

export async function storeMedia(item: StoredMedia): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('indexeddb-write-failed'));
    tx.onabort = () => reject(tx.error ?? new Error('indexeddb-write-aborted'));
  });
}

export async function removeStoredMedia(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('indexeddb-delete-failed'));
    tx.onabort = () => reject(tx.error ?? new Error('indexeddb-delete-aborted'));
  });
}
