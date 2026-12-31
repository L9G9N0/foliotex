import { open, wrap } from './projects';

export const STAGES = ['Interested', 'Applied', 'Online assessment', 'Interview', 'Shortlisted', 'Rejected', 'Offer received'] as const;
export interface Application { id: string; versionId: string; company: string; role: string; stage: (typeof STAGES)[number]; updatedAt: number }

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  const t = db.transaction('applications', mode);
  const done = new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onabort = () => no(t.error); });
  try { return (await Promise.all([wrap(fn(t.objectStore('applications'))), done]))[0]; }
  finally { db.close(); }
}
export const listApplications = () => tx('readonly', s => s.getAll() as IDBRequest<Application[]>);
export const saveApplication = (a: Application) => tx('readwrite', s => s.put(a));
export const removeApplication = (id: string) => tx('readwrite', s => s.delete(id));

