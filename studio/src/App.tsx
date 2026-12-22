import { useEffect, useMemo, useState } from 'react';
import { supabase } from './data/supabase';
import { CloudStore } from './data/cloudStore';
import { LocalStore, memoryKV } from './data/localStore';
import type { Project, ProjectStore } from './data/store';
import { loadUser, LOCAL_USER, ROLE_NAME, type User } from './auth/auth';
import { SignIn } from './ui/SignIn';
import { Projects } from './ui/Projects';
import { Editor } from './ui/Editor';
import { Admin } from './ui/Admin';
import { Compare } from './ui/Compare';

/** This browser's storage, or memory when storage is blocked (private mode, some frames). */
function browserStorage() {
  try {
    const s = window.localStorage;
    s.setItem('vastu-probe', '1');
    s.removeItem('vastu-probe');
    return s;
  } catch {
    return memoryKV();
  }
}

type Screen = { k: 'plans' } | { k: 'edit'; project: Project } | { k: 'admin' } | { k: 'compare' };

export function App() {
  const [user, setUser] = useState<User | null | undefined>(supabase ? undefined : LOCAL_USER);
  const [screen, setScreen] = useState<Screen>({ k: 'plans' });
  const [err, setErr] = useState('');
  const store: ProjectStore = useMemo(() => (supabase ? new CloudStore(supabase) : new LocalStore(browserStorage())), []);

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    const refresh = () => loadUser(db).then(setUser, () => setUser(null));
    void refresh();
    const { data } = db.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') void refresh();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const open = async (id: string) => {
    try {
      setScreen({ k: 'edit', project: await store.get(id) });
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  if (user === undefined) return <main className="signin"><p className="muted">Loading…</p></main>;
  if (user === null && supabase) return <SignIn db={supabase} onDone={() => void loadUser(supabase!).then(setUser)} />;
  if (!user) return null;

  if (screen.k === 'edit') return <Editor key={screen.project.id} store={store} project={screen.project} onClose={() => setScreen({ k: 'plans' })} />;

  return (
    <div className="shell">
      <header className="bar top">
        <strong className="brand">Vastu plan studio</strong>
        <nav>
          <button type="button" className={screen.k === 'plans' ? 'ghost on' : 'ghost'} onClick={() => setScreen({ k: 'plans' })}>My plans</button>
          <button type="button" className={screen.k === 'compare' ? 'ghost on' : 'ghost'} onClick={() => setScreen({ k: 'compare' })}>Compare flats</button>
          {supabase && (user.role === 'admin' || user.role === 'super_admin') && (
            <button type="button" className={screen.k === 'admin' ? 'ghost on' : 'ghost'} onClick={() => setScreen({ k: 'admin' })}>People</button>
          )}
        </nav>
        <span className="who" title={user.contact}>{user.name || user.contact} · {ROLE_NAME[user.role]}</span>
        {supabase && <button type="button" className="ghost" onClick={() => void supabase!.auth.signOut()}>Sign out</button>}
      </header>
      {!supabase && (
        <p className="banner" role="note">
          Local mode: plans are kept in this browser only. Add the Supabase keys to sign in and save to the cloud.
        </p>
      )}
      {err && <p className="banner warn" role="alert">{err}</p>}
      {screen.k === 'admin' && supabase ? <Admin db={supabase} me={user} /> : screen.k === 'compare' ? <Compare store={store} onOpen={open} /> : <Projects store={store} onOpen={open} />}
    </div>
  );
}
