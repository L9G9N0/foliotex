import { useState } from 'react';
import type { StoredProject } from '../db/projects';

const FIELDS = [['title', 'Title'], ['category', 'Category'], ['startDate', 'Start month'], ['endDate', 'End month (empty if ongoing)'],
  ['githubUrl', 'GitHub URL'], ['liveUrl', 'Live URL'], ['advisor', 'Research line: advisor, institution (optional)']] as const;
const AREAS = [['description', 'Short description'], ['contributions', 'Your contributions'],
  ['results', 'Measured results'], ['roleNotes', 'Role-specific descriptions (one "role: text" per line)']] as const;

export function Editor({ initial, onSave, onCancel }: { initial: StoredProject; onSave: (p: StoredProject) => void; onCancel: () => void }) {
  const [p, setP] = useState(initial);
  const [tech, setTech] = useState(initial.tech.join(', '));
  const [bullets, setBullets] = useState(initial.bullets.join('\n'));
  const clean = (s: string, sep: string) => s.split(sep).map(x => x.trim()).filter(Boolean);
  return (
    <form className="card grid gap-4 sm:grid-cols-2" onSubmit={e => {
      e.preventDefault();
      if (!p.title.trim()) return;
      onSave({ ...p, tech: clean(tech, ','), bullets: clean(bullets, '\n'), updatedAt: Date.now() });
    }}>
      {FIELDS.map(([k, label]) => (
        <label key={k}>{label}
          <input required={k === 'title'} type={k.endsWith('Date') ? 'month' : k.endsWith('Url') ? 'url' : 'text'}
            value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} />
        </label>))}
      <label>Tech stack (comma separated)<input value={tech} onChange={e => setTech(e.target.value)} /></label>
      {AREAS.map(([k, label]) => (
        <label key={k} className="sm:col-span-2">{label}
          <textarea rows={2} value={p[k]} onChange={e => setP({ ...p, [k]: e.target.value })} />
        </label>))}
      <label className="sm:col-span-2">Achievement bullets (one per line, **bold**)
        <textarea rows={4} value={bullets} onChange={e => setBullets(e.target.value)} /></label>
      <div className="flex gap-2 border-t border-(--line) pt-4 sm:col-span-2"><button className="primary">Save project</button><button type="button" onClick={onCancel}>Cancel</button></div>
    </form>);
}
