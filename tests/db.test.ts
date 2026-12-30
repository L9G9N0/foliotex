import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { blank, deleteProject, listProjects, parseBackup, saveProjects, toBackup } from '../src/db/projects';

describe('guest storage', () => {
  it('saves, restores from backup and deletes', async () => {
    const p = { ...blank(), title: 'Demo', tech: ['C++'] };
    await saveProjects([p]);
    const [restored] = parseBackup(toBackup(await listProjects()));
    expect(restored).toMatchObject({ id: p.id, title: 'Demo', tech: ['C++'] });
    await deleteProject(p.id);
    expect(await listProjects()).toEqual([]);
  });
  it('rejects bad backups', () => {
    expect(() => parseBackup('{}')).toThrow();
    expect(() => parseBackup('{"version":1,"projects":[{}]}')).toThrow('no title');
  });
});
