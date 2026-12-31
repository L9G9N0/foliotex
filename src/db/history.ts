/** Versions, applications and template: Supabase when signed in, this browser otherwise. */
import { supabase } from './cloud';
import * as localV from './versions';
import * as localA from './applications';
import type { Version } from './versions';
import type { Application } from './applications';

export const signedIn = async () => !!supabase && !!(await supabase.auth.getSession()).data.session;
async function ok<T>(q: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data;
}
type Row = Record<string, any>;

export async function listVersions(): Promise<Version[]> {
  if (!(await signedIn())) return localV.listVersions();
  const rows = await ok<any>(supabase!.from('resume_versions').select('*'));
  return (rows as Row[]).map(r => ({ id: r.id, company: r.company, role: r.role, jd: r.jd, template: r.template, latex: r.latex,
    projectsJson: JSON.stringify(r.projects), createdAt: Date.parse(r.created_at) }));
}
export async function addVersion(v: Version): Promise<void> {
  if (!(await signedIn())) { await localV.addVersion(v); return; }
  await ok(supabase!.from('resume_versions').insert({ id: v.id, company: v.company, role: v.role, jd: v.jd, template: v.template,
    latex: v.latex, projects: JSON.parse(v.projectsJson), created_at: new Date(v.createdAt).toISOString() }));
}
export async function removeVersion(id: string): Promise<void> {
  if (!(await signedIn())) { await localV.removeVersion(id); return; }
  await ok(supabase!.from('resume_versions').delete().eq('id', id));
}
export async function listApplications(): Promise<Application[]> {
  if (!(await signedIn())) return localA.listApplications();
  const rows = await ok<any>(supabase!.from('applications').select('*'));
  return (rows as Row[]).map(r => ({ id: r.id, versionId: r.resume_version_id ?? '', company: r.company, role: r.role, stage: r.stage, updatedAt: Date.parse(r.updated_at) }));
}
export async function saveApplication(a: Application): Promise<void> {
  if (!(await signedIn())) { await localA.saveApplication(a); return; }
  await ok(supabase!.from('applications').upsert({ id: a.id, resume_version_id: a.versionId || null, company: a.company, role: a.role,
    stage: a.stage, updated_at: new Date(a.updatedAt).toISOString() }, { onConflict: 'user_id,id' }));
}
export async function removeApplication(id: string): Promise<void> {
  if (!(await signedIn())) { await localA.removeApplication(id); return; }
  await ok(supabase!.from('applications').delete().eq('id', id));
}
export async function cloudTemplate(): Promise<string | null> {
  const rows = await ok<any>(supabase!.from('templates').select('source').eq('name', 'current'));
  return rows[0]?.source ?? null;
}
export const saveCloudTemplate = async (source: string) =>
  void await ok(supabase!.from('templates').upsert({ name: 'current', source }, { onConflict: 'user_id,name' }));

/** Adds only what is missing, so it never overwrites and can be retried. Versions go first (foreign key). */
export async function addMissing(versions: Version[], apps: Application[]) {
  const haveV = new Set((await listVersions()).map(v => v.id));
  for (const v of versions) if (!haveV.has(v.id)) { await addVersion(v); haveV.add(v.id); }
  const haveA = new Set((await listApplications()).map(a => a.id));
  for (const a of apps) if (!haveA.has(a.id)) await saveApplication({ ...a, versionId: haveV.has(a.versionId) ? a.versionId : '' });
}
