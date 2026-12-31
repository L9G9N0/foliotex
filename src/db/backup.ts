import { parseBackup } from './projects';
import { listProjects, saveProjects } from './repo';
import { addMissing, listApplications, listVersions } from './history';
import { STAGES } from './applications';

export const exportAll = async () => JSON.stringify({ version: 2, projects: await listProjects(), versions: await listVersions(),
  applications: await listApplications(), template: localStorage.getItem('template') });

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
export async function restoreAll(json: string) {
  const d = parseFull(json);
  const have = new Set((await listProjects()).map(p => p.id));
  await saveProjects(d.projects.filter(p => !have.has(p.id)));
  await addMissing(d.versions, d.applications);
  if (d.template !== null && localStorage.getItem('template') === null) localStorage.setItem('template', d.template);
}
