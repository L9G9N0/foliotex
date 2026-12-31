import 'fake-indexeddb/auto';
import { it, expect } from 'vitest';
import { parseFull } from '../src/db/backup';

it('accepts a full backup and rejects a bad stage', () => {
  const a = { id: 'a', versionId: '', company: '', role: '', stage: 'Applied', updatedAt: 1 };
  const file = (x: object) => JSON.stringify({ version: 2, projects: [], versions: [], applications: [x], template: null });
  expect(parseFull(file(a)).applications).toHaveLength(1);
  expect(() => parseFull(file({ ...a, stage: 'Hired' }))).toThrow();
});
