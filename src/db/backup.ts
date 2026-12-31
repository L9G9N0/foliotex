import { parseBackup } from './projects';
import { listProjects, saveProjects } from './repo';
import { addMissing, listApplications, listVersions } from './history';
import { cloudTemplate, saveCloudTemplate } from './history';
import { currentUserId, getDraft, setDraft } from './template';
import { STAGES } from './applications';

export async function exportAll() {
  const uid = await currentUserId();
  // Signed in: the saved account copy, never whatever this browser happens to hold.
  const template = uid ? await cloudTemplate() : getDraft(null);
  return JSON.stringify({ version: 2, projects: await listProjects(), versions: await listVersions(),
    applications: await listApplications(), template });
}

/** Validates the whole file before writing anything. Existing records are kept. */
export function parseFull(json: string) {
  const d = JSON.parse(json);
  const text = (o: any, keys: string[]) => keys.every(k => typeof o?.[k] === 'string');
  if (d?.version !== 2 || !Array.isArray(d.versions) || !Array.isArray(d.applications) ||
    !d.versions.every((v: any) => text(v, ['id', 'company', 'role', 'jd', 'projectsJson', 'template', 'latex']) && Number.isFinite(v.createdAt) && Array.isArray(JSON.parse(v.projectsJson))) ||
    !d.applications.every((a: any) => text(a, ['id', 'versionId', 'company', 'role']) && STAGES.includes(a.stage) && Number.isFinite(a.updatedAt)))
    throw new Error('Not a full FolioTeX backup.');
  return { projects: parseBackup(JSON.stringify({ version: 1, projects: d.projects })), versions: d.versions,
    applications: d.applications, template: typeof d.template === 'string' ? d.template as string : null };
}
/** Returns a note when an existing template was kept. */
export async function restoreAll(json: string): Promise<string> {
  const d = parseFull(json);
  const have = new Set((await listProjects()).map(p => p.id));
  await saveProjects(d.projects.filter(p => !have.has(p.id)));
  await addMissing(d.versions, d.applications);
  if (d.template === null) return 'Backup restored.';
  const uid = await currentUserId();
  const existing = uid ? await cloudTemplate() : getDraft(null);
  if (existing !== null) return existing === d.template ? 'Backup restored.' : 'Backup restored. Your existing template was kept.';
  if (uid) await saveCloudTemplate(d.template);
  setDraft(uid, d.template);
  return 'Backup restored.';
}
