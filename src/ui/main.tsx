import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import '@fontsource-variable/inter';
import { Moon, Sun, ClipboardList, FileText, FolderOpen, LogIn, LogOut, Upload } from 'lucide-react';
import { App } from './App';
import { Builder } from './Builder';
import { Tracker } from './Tracker';
import { supabase } from '../db/cloud';
import { migrateGuest } from '../db/repo';
import './style.css';

function Root() {
  const [dark, setDark] = useState(() => (localStorage.getItem('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark');
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); }, [dark]);
  const [builder, setBuilder] = useState(false);
  const [user, setUser] = useState<string | null>(null);
  const [tracker, setTracker] = useState(false);
  const setMsg = (m: string) => { if (m) toast(m); };
  const [copies, setCopies] = useState(0);
  useEffect(() => {
    const sub = supabase?.auth.onAuthStateChange((_e, s) => setUser(s?.user.id ?? null));
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  const login = async () => {
    const { error } = await supabase!.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: location.origin + import.meta.env.BASE_URL } });
    if (error) setMsg(error.message);
  };
  const migrate = async () => {
    if (!confirm('Copy guest projects, versions, applications and template into your account?')) return;
    try { setMsg(`Copied ${await migrateGuest()} projects.`); setCopies(c => c + 1); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Copy failed.'); }
  };
  return (<>
    <Toaster richColors position="bottom-right" theme={dark ? 'dark' : 'light'} />
    <header className="sticky top-0 z-10 border-b border-(--line) bg-(--card)">
    <nav aria-label="Main" className="mx-auto flex max-w-4xl flex-wrap items-center gap-2 px-4 py-3">
      <h1 className="mr-2 text-lg font-bold text-(--blue)">FolioTeX</h1>
      <button className={builder || tracker ? '' : 'primary'} onClick={() => { setBuilder(false); setTracker(false); }}><FolderOpen size={16} />Library</button>
      <button className={builder && !tracker ? 'primary' : ''} onClick={() => { setBuilder(true); setTracker(false); }}><FileText size={16} />Resume builder</button>
      <button className={tracker ? 'primary' : ''} onClick={() => setTracker(true)}><ClipboardList size={16} />Tracker</button>
      <span className="mr-auto" />
      <button aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={() => { setDark(!dark); localStorage.setItem('theme', dark ? 'light' : 'dark'); }}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
      {supabase && (user ? <>
        <button onClick={() => void migrate()}><Upload size={16} />Copy guest data</button>
        <button onClick={() => void supabase!.auth.signOut()}><LogOut size={16} />Log out</button>
      </> : <button onClick={() => void login()}><LogIn size={16} />Sign in with GitHub</button>)}
    </nav>
    </header>
    <p className="mx-auto max-w-4xl px-4 pt-3 text-sm text-(--muted)">{user ? 'Signed in: projects are stored in your account. Versions and applications sync too; templates sync when you save them.' : 'Guest mode.'}</p>
    <div key={`${user}-${copies}`}>
      <div hidden={builder || tracker}><App /></div>
      {builder && !tracker && <Builder userId={user} />}
      {tracker && <Tracker />}
    </div>
  </>);
}
createRoot(document.getElementById('root')!).render(<Root />);
