import * as local from './projects';
import { deleteCloud, listCloud, saveCloud, supabase } from './cloud';

const signedIn = async () => !!supabase && !!(await supabase.auth.getSession()).data.session;
export const listProjects = async () => (await signedIn()) ? listCloud() : local.listProjects();
export const saveProjects = async (ps: local.StoredProject[]) => (await signedIn()) ? saveCloud(ps) : local.saveProjects(ps);
export const deleteProject = async (id: string) => (await signedIn()) ? deleteCloud(id) : local.deleteProject(id);

/** Copies only projects the account lacks, so retrying is safe. The guest copy is kept. */
export async function migrateGuest(): Promise<number> {
  const have = new Set((await listCloud()).map(p => p.id));
  const missing = (await local.listProjects()).filter(p => !have.has(p.id));
  await saveCloud(missing);
  return missing.length;
}
