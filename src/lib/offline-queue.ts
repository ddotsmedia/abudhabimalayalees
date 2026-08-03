// PWA & Rich Text Phase 3 — real, scoped-down offline draft queueing:
// a genuinely failed POST (network error) gets queued in IndexedDB and
// retried on the browser's `online` event, for the two specific forms
// this phase already touches for TipTap integration (review
// submission, business description create/edit — see
// business-reviews-section.tsx/business-register-form.tsx). Not a
// generic omniscient offline-everything system — every other mutation
// in this app still just fails normally when offline, same as before
// this phase.
const DB_NAME = 'adm-offline-queue';
const STORE_NAME = 'pending';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export type QueuedMutation<T = unknown> = { id: number; kind: string; payload: T; queuedAt: number };

export async function queueMutation(kind: string, payload: unknown): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).add({ kind, payload, queuedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listQueuedMutations<T = unknown>(kind: string): Promise<QueuedMutation<T>[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => resolve((req.result as QueuedMutation<T>[]).filter((m) => m.kind === kind));
    req.onerror = () => reject(req.error);
  });
}

export async function removeQueuedMutation(id: number): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// A real network failure (fetch never reached the server), NOT a
// normal 4xx/5xx application error — those should surface to the user
// as a real validation/server error, never get silently swallowed into
// the offline queue. `!navigator.onLine` is the strongest real signal;
// a bare `TypeError` from the fetch layer itself ("Failed to fetch"/
// "NetworkError") is the fallback for the rarer case where the browser
// still reports itself online but the request genuinely couldn't
// reach the server.
export function isLikelyOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (err instanceof TypeError) return true;
  const cause = (err as { cause?: unknown })?.cause;
  return cause instanceof TypeError;
}
