import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Briefcase } from 'lucide-react';
import { Empty } from '../components/ui/states';
import { STAGES, type Application } from '../db/applications';
import { exportAll, restoreAll } from '../db/backup';
import { clearDrafts } from '../db/template';
import { listApplications, listVersions, removeApplication, saveApplication, signedIn } from '../db/history';
import type { Version } from '../db/versions';
import { supabase } from '../db/cloud';

async function eraseAll() {
  if (supabase && (await supabase.auth.getSession()).data.session)
    for (const table of ['applications', 'resume_versions', 'projects', 'skills', 'templates', 'job_descriptions']) {
      const { error } = await supabase.from(table).delete().not('id', 'is', null);
      if (error) throw new Error(error.message);
    }
  await new Promise<void>((ok, no) => { const r = indexedDB.deleteDatabase('foliotex'); r.onsuccess = () => ok(); r.onerror = () => no(r.error); });
  clearDrafts();
}

export function Tracker() {
  const [apps, setApps] = useState<Application[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [pick, setPick] = useState('');
  const setMsg = (m: string) => { if (m) toast(m); };
  const [account, setAccount] = useState(false);
  useEffect(() => { void signedIn().then(setAccount); }, []);
  const run = async (job: () => Promise<unknown> = async () => {}) => {
    try { setMsg(''); await job(); setApps(await listApplications()); setVersions(await listVersions()); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Something failed.'); }
  };
  useEffect(() => { void run(); }, []);
  const label = (v: Version) => `${v.company || 'No company'}, ${v.role || 'no role'}, ${new Date(v.createdAt).toLocaleDateString()}`;

  return (
    <main className="mx-auto max-w-4xl space-y-3 p-4">
      <h2 className="text-lg font-bold">Applications</h2>
      <select aria-label="Resume version" value={pick} onChange={e => setPick(e.target.value)}>
        <option value="">Choose a saved resume version</option>
        {versions.map(v => <option key={v.id} value={v.id}>{label(v)}</option>)}
      </select>
      <button className="primary" disabled={!pick} onClick={() => {
        const v = versions.find(x => x.id === pick)!;
        void run(() => saveApplication({ id: crypto.randomUUID(), versionId: v.id, company: v.company, role: v.role, stage: 'Interested', updatedAt: Date.now() }));
      }}>Track application</button>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{STAGES.map(s => <div key={s} className="card !p-3"><p className="text-2xl font-bold">{apps.filter(a => a.stage === s).length}</p><p className="text-xs text-(--muted)">{s}</p></div>)}</div>
      {!apps.length && <Empty icon={Briefcase}>No applications yet. Save a resume version in the builder first.</Empty>}
      {apps.map(a => (
        <div key={a.id} className="card flex flex-wrap items-center gap-2">
          <span className="mr-auto">{a.company || 'No company'}, {a.role || 'no role'}{!versions.some(v => v.id === a.versionId) && ' (resume version deleted)'}</span>
          <select aria-label="Stage" className="!w-auto" value={a.stage} onChange={e => void run(() => saveApplication({ ...a, stage: e.target.value as Application['stage'], updatedAt: Date.now() }))}>
            {STAGES.map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={() => { if (confirm('Delete this application?')) void run(() => removeApplication(a.id)); }}>Delete</button>
        </div>))}
      <h2 className="text-lg font-bold">Your data</h2>
      <button onClick={() => void run(async () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([await exportAll()], { type: 'application/json' }));
        a.download = 'foliotex-full-backup.json'; a.click(); URL.revokeObjectURL(a.href);
      })}>Export everything</button>
      <label className="btn ml-2">Restore backup<input type="file" accept=".json" className="sr-only" onChange={e => {
        const f = e.target.files?.[0]; e.target.value = '';
        if (f) { let note = ''; void run(async () => { note = await restoreAll(await f.text()); }).then(() => { if (note) setMsg(note); }); }
      }} /></label>
      <button className="ml-2 text-red-600" onClick={() => {
        if (confirm('Permanently delete all projects, versions and applications in this browser, and account data if signed in?'))
          void eraseAll().then(() => location.reload(), e => setMsg(String(e.message ?? e)));
      }}>Delete all my data</button>
      {account && <button className="ml-2 text-red-600" onClick={() => {
        if (prompt('This permanently deletes your login account and all its data. Type DELETE to continue.') !== 'DELETE') return;
        void run(async () => {
          const { error } = await supabase!.rpc('delete_account');
          if (error) throw new Error(error.message);
          await supabase!.auth.signOut({ scope: 'local' });
          await eraseAll();
          location.reload();
        });
      }}>Delete my account</button>}
    </main>);
}
