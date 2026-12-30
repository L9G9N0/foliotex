import { useEffect, useState } from 'react';
import { blank, parseBackup, toBackup, type StoredProject } from '../db/projects';
import { deleteProject, listProjects, saveProjects } from '../db/repo';
import { Editor } from './Editor';

export function App() {
  const [items, setItems] = useState<StoredProject[] | null>(null);
  const [editing, setEditing] = useState<StoredProject | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'new' | 'title'>('new');
  const [error, setError] = useState('');
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);

  const run = async (job: () => Promise<unknown> = async () => {}) => {
    try { setError(''); await job(); setItems(await listProjects()); return true; }
    catch (e) { setError(e instanceof Error ? e.message : 'Storage failed.'); return false; }
  };
  useEffect(() => { void run(); }, []);

  const categories = [...new Set((items ?? []).map(p => p.category).filter(Boolean))];
  const shown = (items ?? [])
    .filter(p => (!category || p.category === category) &&
      [p.title, p.description, ...p.tech].join(' ').toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : b.updatedAt - a.updatedAt);

  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toBackup(items ?? [])], { type: 'application/json' }));
    a.download = 'foliotex-backup.json'; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">FolioTeX</h1>
        <button onClick={() => setDark(!dark)}>{dark ? 'Light mode' : 'Dark mode'}</button>
        <button onClick={exportJson} disabled={!items?.length}>Export backup</button>
        <label className="btn">Import backup<input type="file" accept=".json" className="sr-only" onChange={e => {
          const file = e.target.files?.[0]; e.target.value = '';
          if (file) void run(async () => saveProjects(parseBackup(await file.text())));
        }} /></label>
        <button className="primary" onClick={() => setEditing(blank())}>Add project</button>
      </header>
      
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {editing ? (
        <Editor key={editing.id} initial={editing} onCancel={() => setEditing(null)}
          onSave={async p => { if (await run(() => saveProjects([p]))) setEditing(null); }} />
      ) : (<>
        <div className="grid gap-2 sm:grid-cols-3">
          <input aria-label="Search" placeholder="Search title or tech" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value as 'new' | 'title')}>
            <option value="new">Recently updated</option><option value="title">Title A to Z</option>
          </select>
        </div>
        {!items ? <p>{error ? '' : 'Loading projects…'}</p> : !shown.length ?
          <p>{items.length ? 'No project matches. Clear the search or category.' : 'No projects yet. Add one or import a backup.'}</p> : (
          <ul className="divide-y divide-(--line) rounded-lg border border-(--line) bg-(--card)">
            {shown.map(p => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 p-3">
                <div className="mr-auto"><h2 className="font-semibold">{p.title}</h2><p className="text-sm">{p.tech.join(', ')}</p></div>
                <button onClick={() => setEditing(p)}>Edit</button>
                <button onClick={() => void run(() => saveProjects([{ ...p, id: crypto.randomUUID(), title: `${p.title} (copy)`, updatedAt: Date.now() }]))}>Duplicate</button>
                <button onClick={() => { if (confirm(`Delete "${p.title}"?`)) void run(() => deleteProject(p.id)); }}>Delete</button>
              </li>))}
          </ul>)}
      </>)}
    </main>);
}
