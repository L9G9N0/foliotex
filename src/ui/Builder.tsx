import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { StoredProject } from '../db/projects';
import { listProjects } from '../db/repo';
import { addVersion, listVersions, removeVersion } from '../db/history';
import { cloudTemplate, saveCloudTemplate, signedIn } from '../db/history';
import type { Version } from '../db/versions';
import { extractSkills, rankProjects } from '../recommend/rank';
import { applyTarget, findTargets } from '../latex/insert';
import { FileText } from 'lucide-react';
import { Empty, Skeleton } from '../components/ui/states';
import { Latex } from './Latex';
import { getDraft, setDraft } from '../db/template';
import { inLongtable, projectRows, projectSection, projectTable, GENERIC } from '../latex/generate';

function download(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

export function Builder({ userId }: { userId: string | null }) {
  const [projects, setProjects] = useState<StoredProject[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [jd, setJd] = useState('');
  const [template, setTemplate] = useState(() => getDraft(userId) ?? GENERIC);
  const [mode, setMode] = useState<'block' | 'section' | 'resume'>('block');
  const [picked, setPicked] = useState<string[]>([]);
  const [off, setOff] = useState<string[]>([]);
  const [target, setTarget] = useState(-1);
  const [order, setOrder] = useState<Record<string, number[]>>({});
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [drag, setDrag] = useState('');
  const [loading, setLoading] = useState(true);
  const setMsg = (m: string) => { if (m) toast(m); };
  const [account, setAccount] = useState(false);
  useEffect(() => { void signedIn().then(setAccount); }, []);

  const run = async (job: () => Promise<unknown>, done = '') => {
    try { await job(); setVersions(await listVersions()); setMsg(done); }
    catch { setMsg('Browser storage failed. Nothing was saved.'); }
  };
  useEffect(() => { void run(async () => setProjects(await listProjects())).finally(() => setLoading(false)); }, []);

  // A new device has no draft yet, so start from the account's saved template.
  useEffect(() => {
    if (userId && getDraft(userId) === null)
      void cloudTemplate().then(t => { if (t !== null && getDraft(userId) === null) setTemplate(t); }, () => setMsg('Account template could not be loaded.'));
  }, [userId]);
  const ranked = rankProjects(projects, role, jd);
  const wanted = extractSkills(jd);
  const indexes = (p: StoredProject) => {
    const saved = (order[p.id] ?? []).filter(i => i < p.bullets.length);
    return [...saved, ...p.bullets.map((_, i) => i).filter(i => !saved.includes(i))];
  };
  const text = (p: StoredProject, i: number) => edits[`${p.id}:${i}`] ?? p.bullets[i] ?? '';
  const chosen = picked.flatMap(id => projects.filter(p => p.id === id))
    .map(p => ({ ...p, bullets: indexes(p).filter(i => !off.includes(`${p.id}:${i}`)).map(i => text(p, i)).filter(Boolean) }));
  const rows = projectRows(chosen);
  const targets = findTargets(template);
  const t = targets[target];
  const latex = t ? applyTarget(template, t, inLongtable(template, t.start) ? rows : projectTable(rows)) : '';
  const output = mode === 'block' ? rows : mode === 'section' ? projectSection(rows) : latex;
  const part = mode === 'section' ? projectSection(rows) : mode === 'block' ? rows : projectTable(rows);
  const ready = chosen.length > 0 && !!latex;
  const moveBullet = (p: StoredProject, at: number, to: number) => {
    const next = indexes(p);
    if (to < 0 || to >= next.length) return;
    next.splice(to, 0, ...next.splice(at, 1));
    setOrder({ ...order, [p.id]: next });
  };
  const bold = (key: string, el: HTMLTextAreaElement, value: string) => {
    const { selectionStart: a, selectionEnd: b } = el;
    if (a < b) setEdits({ ...edits, [key]: `${value.slice(0, a)}**${value.slice(a, b)}**${value.slice(b)}` });
    else setMsg('Select the text to bold first.');
  };
  const toggle = (list: string[], x: string) => list.includes(x) ? list.filter(y => y !== x) : [...list, x];
  const move = (id: string, to: number) => {
    if (to < 0 || to >= picked.length) return;
    const next = picked.filter(x => x !== id); next.splice(to, 0, id); setPicked(next);
  };
  const changeTemplate = (v: string) => {
    setTemplate(v); setTarget(-1);
    try { setDraft(userId, v); } catch { setMsg('Template could not be saved.'); }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-4">
      <div className="grid gap-2 sm:grid-cols-2">
        <input aria-label="Company" placeholder="Company" value={company} onChange={e => setCompany(e.target.value)} />
        <input aria-label="Job role" placeholder="Job role" value={role} onChange={e => setRole(e.target.value)} />
        <textarea aria-label="Job description" placeholder="Paste the job description" rows={5} className="sm:col-span-2" value={jd} onChange={e => setJd(e.target.value)} />
      </div>

      <h2 className="text-lg font-bold">Recommended projects</h2>
      {loading ? <Skeleton /> : !projects.length && <Empty icon={FileText}>Add projects in the library first.</Empty>}
      {ranked.map(r => {
        const p = projects.find(x => x.id === r.id)!;
        return (
          <div key={r.id} className="rounded-lg border border-(--line) bg-(--card) p-3">
            <label className="flex gap-2 font-semibold"><input type="checkbox" className="!w-auto" checked={picked.includes(r.id)} onChange={() => setPicked(toggle(picked, r.id))} />
              {p.title} (relevance {r.score.toFixed(2)})</label>
            <p className="text-sm">Matching: {r.matching.join(', ') || 'none'}. Missing: {r.missing.join(', ') || 'none'}. {r.reasons.join('; ')}.</p>
            {picked.includes(r.id) && indexes(p).map((i, at) => {
              const key = `${r.id}:${i}`, value = text(p, i);
              return (
                <div key={key} className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  <input type="checkbox" aria-label="Include bullet" className="!w-auto" checked={!off.includes(key)} onChange={() => setOff(toggle(off, key))} />
                  <textarea aria-label="Bullet text" rows={2} className="!w-auto flex-1" value={value} onChange={e => setEdits({ ...edits, [key]: e.target.value })} />
                  <button onClick={e => bold(key, e.currentTarget.parentElement!.querySelector('textarea')!, value)}>Bold</button>
                  <button onClick={() => moveBullet(p, at, at - 1)}>Up</button>
                  <button onClick={() => moveBullet(p, at, at + 1)}>Down</button>
                  {[...extractSkills(value)].some(s => wanted.has(s)) && <strong>Matches job</strong>}
                </div>);
            })}
          </div>);
      })}

      <h2 className="text-lg font-bold">Order in resume</h2>
      <ol className="space-y-1">{chosen.map((p, i) => (
        <li key={p.id} draggable onDragStart={() => setDrag(p.id)} onDragOver={e => e.preventDefault()} onDrop={() => move(drag, i)}
          className="flex cursor-grab items-center gap-2 rounded border border-(--line) p-2">
          <span className="mr-auto">{p.title}</span>
          <button aria-label={`Move ${p.title} up`} onClick={() => move(p.id, i - 1)}>Up</button>
          <button aria-label={`Move ${p.title} down`} onClick={() => move(p.id, i + 1)}>Down</button>
        </li>))}</ol>

      <h2 className="text-lg font-bold">Template</h2>
      {account && <div className="flex gap-2">
        <button onClick={() => void run(() => saveCloudTemplate(template), 'Template saved to account.')}>Save template to account</button>
        <button onClick={() => void run(async () => { const t = await cloudTemplate(); if (t === null) setMsg('No template saved yet.'); else if (confirm('Replace the template below with your account copy?')) changeTemplate(t); })}>Load from account</button>
      </div>}
      <input aria-label="Upload template" type="file" accept=".tex" onChange={async e => { const f = e.target.files?.[0]; if (f) changeTemplate(await f.text()); }} />
      <textarea aria-label="LaTeX template" rows={8} className="font-mono text-sm" value={template} onChange={e => changeTemplate(e.target.value)} />
      <select aria-label="Output mode" value={mode} onChange={e => setMode(e.target.value as typeof mode)}>
        <option value="block">Project block only</option><option value="section">Complete Projects section</option><option value="resume">Complete resume</option>
      </select>
      <select aria-label="Where to insert projects" value={target} onChange={e => setTarget(Number(e.target.value))}>
        <option value={-1}>{targets.length ? 'Choose where to insert (required)' : 'No insertion point found'}</option>
        {targets.map((x, i) => <option key={i} value={i}>{x.label}</option>)}
      </select>

      {t && <details open><summary>This part of your template will be replaced</summary><pre className="max-h-40 overflow-auto text-sm">{template.slice(t.start, t.end)}</pre></details>}
      <h2 className="text-lg font-bold">LaTeX source (not a compiled PDF)</h2>
      <Latex source={output || '% Choose where to insert the projects.'} />
      <h2 className="text-lg font-bold">Approximate content preview (not a PDF)</h2>
      {chosen.map(p => <div key={p.id}><strong>{p.title}</strong> <em>{p.tech.join(', ')}</em>
        <ul className="list-disc pl-5">{p.bullets.map((b, i) => <li key={i}>{b.split('**').map((s, j) => j % 2 ? <strong key={j}>{s}</strong> : s)}</li>)}</ul></div>)}
      <div className="flex flex-wrap gap-2">
        <button disabled={!chosen.length || !output} onClick={() => navigator.clipboard.writeText(output).then(() => setMsg('Copied.'), () => setMsg('Copy failed.'))}>Copy LaTeX Code</button>
        <button disabled={!chosen.length} onClick={() => download('projects.tex', part)}>Download projects.tex</button>
        <button disabled={!ready} onClick={() => download('resume.tex', latex)}>Download resume.tex</button>
        <button className="primary" disabled={!ready} onClick={() => void run(() => addVersion({
          id: crypto.randomUUID(), company, role, jd, template, latex, projectsJson: JSON.stringify(chosen), createdAt: Date.now() }), 'Version saved.')}>Save version</button>
      </div>

      <h2 className="text-lg font-bold">Saved versions</h2>
      {versions.sort((a, b) => b.createdAt - a.createdAt).map(v => (
        <details key={v.id} className="rounded border border-(--line) p-2">
          <summary>{v.company || 'No company'}, {v.role || 'no role'}, {new Date(v.createdAt).toLocaleString()}</summary>
          <pre className="max-h-60 overflow-auto text-sm">{v.latex}</pre>
          <div className="flex gap-2">
            <button onClick={() => download('resume.tex', v.latex)}>Download</button>
            <button onClick={() => void run(() => addVersion({ ...v, id: crypto.randomUUID(), createdAt: Date.now() }))}>Duplicate</button>
            <button onClick={() => { if (confirm('Delete this version?')) void run(() => removeVersion(v.id)); }}>Delete</button>
          </div>
        </details>))}
    </main>);
}
