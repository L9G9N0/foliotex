import 'fake-indexeddb/auto';
import { it, expect, vi, beforeEach } from 'vitest';

// In-memory stand-in: rows are visible only to the current user, like RLS.
const state = vi.hoisted(() => ({ uid: null as string | null, templates: new Map<string, string>() }));
vi.mock('../src/db/cloud', () => {
  const rows = (table: string) => {
    const data = table === 'templates' && state.templates.has(state.uid!) ? [{ source: state.templates.get(state.uid!) }] : [];
    const q: any = { eq: () => q, then: (ok: any) => ok({ data, error: null }) };
    return q;
  };
  return {
    supabase: {
      auth: { getSession: async () => ({ data: { session: state.uid ? { user: { id: state.uid } } : null } }) },
      from: (table: string) => ({
        select: () => rows(table),
        upsert: async (r: any) => { state.templates.set(state.uid!, r.source); return { data: null, error: null }; },
      }),
    },
    listCloud: async () => [], saveCloud: async () => {}, deleteCloud: async () => {},
  };
});
import { exportAll, restoreAll } from '../src/db/backup';
import { getDraft, setDraft } from '../src/db/template';

const file = (template: string) => JSON.stringify({ version: 2, projects: [], versions: [], applications: [], template });
beforeEach(() => {
  const store: Record<string, string> = {};
  vi.stubGlobal('localStorage', { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } });
  state.uid = null; state.templates.clear();
});

it('exports the account template, not a browser draft', async () => {
  setDraft(null, 'guest'); setDraft('a', 'unsaved draft'); state.templates.set('a', 'cloud A'); state.uid = 'a';
  expect(JSON.parse(await exportAll()).template).toBe('cloud A');
  state.templates.clear();
  expect(JSON.parse(await exportAll()).template).toBeNull();
});
it('restores to the account when signed in and keeps an existing one', async () => {
  state.uid = 'a';
  await restoreAll(file('restored'));
  expect(state.templates.get('a')).toBe('restored');
  expect(getDraft('a')).toBe('restored');
  expect(getDraft(null)).toBeNull();
  expect(await restoreAll(file('other'))).toContain('kept');
  expect(state.templates.get('a')).toBe('restored');
});
it('restores to the browser for a guest', async () => {
  await restoreAll(file('mine'));
  expect(getDraft(null)).toBe('mine');
  expect(state.templates.size).toBe(0);
});
it('never shows one account another account\'s template', async () => {
  state.uid = 'a'; await restoreAll(file('secret A'));
  state.uid = 'b';
  expect(getDraft('b')).toBeNull();
  expect(JSON.parse(await exportAll()).template).toBeNull();
  state.uid = null;
  expect(JSON.parse(await exportAll()).template).toBeNull();
});
