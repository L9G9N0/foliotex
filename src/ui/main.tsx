import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ClipboardList, FileText, FolderOpen, LogIn, LogOut, Upload } from 'lucide-react';
import { App } from './App';
import { Builder } from './Builder';
import { Tracker } from './Tracker';
import { supabase } from '../db/cloud';
import { migrateGuest } from '../db/repo';
import './style.css';

function Root() {
  const [builder, setBuilder] = useState(false);
  const [user, setUser] = useState<string | null>(null);
  const [tracker, setTracker] = useState(false);
  const [msg, setMsg] = useState('');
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
    <nav className="mx-auto flex max-w-4xl flex-wrap gap-2 p-4">
      <button className={builder || tracker ? '' : 'primary'} onClick={() => { setBuilder(false); setTracker(false); }}><FolderOpen size={16} />Library</button>
      <button className={builder && !tracker ? 'primary' : ''} onClick={() => { setBuilder(true); setTracker(false); }}><FileText size={16} />Resume builder</button>
      <button className={tracker ? 'primary' : ''} onClick={() => setTracker(true)}><ClipboardList size={16} />Tracker</button>
      <span className="mr-auto" />
      {supabase && (user ? <>
        <button onClick={() => void migrate()}><Upload size={16} />Copy guest data</button>
        <button onClick={() => void supabase!.auth.signOut()}><LogOut size={16} />Log out</button>
      </> : <button onClick={() => void login()}><LogIn size={16} />Sign in with GitHub</button>)}
    </nav>
    <p role="status" className="mx-auto max-w-4xl px-4">{msg}</p>
    <p className="mx-auto max-w-4xl px-4">{user ? 'Signed in: projects are stored in your account. Versions and applications sync too; templates sync when you save them.' : 'Guest mode.'}</p>
    <div key={`${user}-${copies}`}>
      <div hidden={builder || tracker}><App /></div>
      {builder && !tracker && <Builder userId={user} />}
      {tracker && <Tracker />}
    </div>
  </>);
}
createRoot(document.getElementById('root')!).render(<Root />);
