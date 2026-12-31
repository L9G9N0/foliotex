import type { Project } from '../recommend/rank';

export interface StoredProject extends Project {
  startDate: string; endDate: string; githubUrl: string; liveUrl: string;
  contributions: string; results: string; advisor: string; roleNotes: string; updatedAt: number;
}
const TEXT = ['id', 'title', 'description', 'category', 'startDate', 'endDate', 'githubUrl',
  'liveUrl', 'contributions', 'results', 'advisor', 'roleNotes'] as const;

export const blank = (): StoredProject => ({
  id: crypto.randomUUID(), title: '', description: '', category: '', tech: [], bullets: [], startDate: '',
  endDate: '', githubUrl: '', liveUrl: '', contributions: '', results: '', advisor: '', roleNotes: '', updatedAt: Date.now(),
});

export const wrap = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => {
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
export function open() {
  const r = indexedDB.open('foliotex', 3);
  r.onupgradeneeded = () => {
    for (const n of ['projects', 'versions', 'applications'])
      if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n, { keyPath: 'id' });
  };
  return wrap(r);
}
async function write(fn: (s: IDBObjectStore) => void): Promise<void> {
  const db = await open();
  await new Promise<void>((ok, no) => {
    const tx = db.transaction('projects', 'readwrite');
    tx.oncomplete = () => ok(); tx.onabort = () => no(tx.error);
    fn(tx.objectStore('projects'));
  });
  db.close();
}
export async function listProjects(): Promise<StoredProject[]> {
  const db = await open();
  const all = await wrap(db.transaction('projects').objectStore('projects').getAll());
  db.close();
  return all as StoredProject[];
}
export const saveProjects = (ps: StoredProject[]) => write(s => ps.forEach(p => s.put(p)));
export const deleteProject = (id: string) => write(s => { s.delete(id); });

export const toBackup = (projects: StoredProject[]) => JSON.stringify({ version: 1, projects }, null, 2);
/** Validates everything before returning, so a bad file imports nothing. */
export function parseBackup(json: string): StoredProject[] {
  const data = JSON.parse(json) as { version?: unknown; projects?: unknown };
  if (data?.version !== 1 || !Array.isArray(data.projects)) throw new Error('This is not a FolioTeX backup.');
  return data.projects.map((raw, i) => {
    const r = (raw ?? {}) as Record<string, unknown>;
    const out = blank();
    for (const k of TEXT) if (typeof r[k] === 'string') out[k] = r[k] as string;
    for (const k of ['tech', 'bullets'] as const) {
      const v = r[k];
      if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === 'string');
    }
    if (!out.title.trim()) throw new Error(`Project ${i + 1} has no title.`);
    return out;
  });
}
