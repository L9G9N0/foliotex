import { createClient } from '@supabase/supabase-js';
import type { StoredProject } from './projects';

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
/** null without configuration, so guest mode needs no Supabase. */
export const supabase = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

type Row = Record<string, any>;
export async function listCloud(): Promise<StoredProject[]> {
  const { data, error } = await supabase!.from('projects').select('*, project_bullets(position, body)');
  if (error) throw new Error(error.message);
  return (data as Row[]).map(r => ({
    id: r.id, title: r.title, description: r.description, category: r.category, tech: r.tech,
    bullets: (r.project_bullets as Row[]).sort((a, b) => a.position - b.position).map(b => b.body),
    startDate: r.start_date, endDate: r.end_date, githubUrl: r.github_url, liveUrl: r.live_url,
    contributions: r.contributions, results: r.results, advisor: r.advisor, roleNotes: r.role_notes,
    updatedAt: Date.parse(r.updated_at),
  }));
}
export async function saveCloud(ps: StoredProject[]) {
  for (const p of ps) {
    const { error } = await supabase!.rpc('save_project', { p });
    if (error) throw new Error(error.message);
  }
}
export async function deleteCloud(id: string) {
  const { error } = await supabase!.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
