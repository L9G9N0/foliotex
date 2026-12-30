import { open, wrap } from './projects';
export interface Version { id: string; company: string; role: string; jd: string; projectsJson: string; template: string; latex: string; createdAt: number }

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  const t = db.transaction('versions', mode);
  const done = new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onabort = () => no(t.error); });
  try {
    // Await both together, so neither rejection goes unhandled.
    const [result] = await Promise.all([wrap(fn(t.objectStore('versions'))), done]);
    return result;
  } finally { db.close(); }
}
/** `add` fails on an existing id, so a saved snapshot cannot be overwritten. */
export const addVersion = (v: Version) => tx('readwrite', s => s.add(v));
export const listVersions = () => tx('readonly', s => s.getAll() as IDBRequest<Version[]>);
export const removeVersion = (id: string) => tx('readwrite', s => s.delete(id));
