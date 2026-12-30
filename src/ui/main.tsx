import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Builder } from './Builder';
import { supabase } from '../db/cloud';
import { migrateGuest } from '../db/repo';
import './style.css';

function Root() {
  const [builder, setBuilder] = useState(false);
  const [user, setUser] = useState<string | null>(null);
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
    if (!confirm('Copy guest projects from this browser into your account?')) return;
    try { setMsg(`Copied ${await migrateGuest()} projects.`); setCopies(c => c + 1); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Copy failed.'); }
  };
  return (<>
    <nav className="mx-auto flex max-w-4xl flex-wrap gap-2 p-4">
      <button className={builder ? '' : 'primary'} onClick={() => setBuilder(false)}>Library</button>
      <button className={builder ? 'primary' : ''} onClick={() => setBuilder(true)}>Resume builder</button>
      <span className="mr-auto" />
      {supabase && (user ? <>
        <button onClick={() => void migrate()}>Copy guest projects</button>
        <button onClick={() => void supabase!.auth.signOut()}>Log out</button>
      </> : <button onClick={() => void login()}>Sign in with GitHub</button>)}
    </nav>
    <p role="status" className="mx-auto max-w-4xl px-4">{msg}</p>
    <p className="mx-auto max-w-4xl px-4">{user ? 'Signed in: projects are stored in your account. Templates and saved versions stay in this browser.' : 'Guest mode.'}</p>
    <div key={`${user}-${copies}`}>
      <div hidden={builder}><App /></div>
      {builder && <Builder />}
    </div>
  </>);
}
createRoot(document.getElementById('root')!).render(<Root />);
