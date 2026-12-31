/** One local draft per account, plus one for the guest, so accounts never share a draft. */
import { supabase } from './cloud';

export const templateKey = (uid: string | null) => uid ? `template:${uid}` : 'template';
export const getDraft = (uid: string | null) => localStorage.getItem(templateKey(uid));
export const setDraft = (uid: string | null, source: string) => localStorage.setItem(templateKey(uid), source);
export const currentUserId = async (): Promise<string | null> =>
  (await supabase?.auth.getSession())?.data.session?.user.id ?? null;
export const clearDrafts = () =>
  Object.keys(localStorage).filter(k => k === 'template' || k.startsWith('template:')).forEach(k => localStorage.removeItem(k));
