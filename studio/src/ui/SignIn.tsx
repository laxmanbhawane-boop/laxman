import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readContact, sendCode, verifyCode } from '../auth/auth';

export function SignIn({ db, onDone }: { db: SupabaseClient; onDone: () => void }) {
  const [contact, setContact] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'ask' | 'code'>('ask');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await f();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const c = readContact(contact);
  return (
    <main className="signin">
      <h1>Vastu plan studio</h1>
      <p className="muted">Draw your home to exact inside sizes and see where each room falls by Vastu.</p>
      {step === 'ask' ? (
        <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await sendCode(db, contact); setStep('code'); }); }}>
          <label className="field">
            <span>Mobile number or email</span>
            <input autoFocus inputMode="email" autoComplete="username" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="98765 43210" />
          </label>
          <button type="submit" disabled={busy || !c}>{busy ? 'Sending…' : 'Send me a code'}</button>
        </form>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await verifyCode(db, contact, code); onDone(); }); }}>
          <p>We sent a code to {c && 'phone' in c ? c.phone : contact}.</p>
          <label className="field">
            <span>Code</span>
            <input autoFocus inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <div className="row">
            <button type="submit" disabled={busy || code.replace(/\D/g, '').length < 6}>{busy ? 'Checking…' : 'Sign in'}</button>
            <button type="button" className="ghost" onClick={() => { setStep('ask'); setCode(''); }}>Change number</button>
          </div>
        </form>
      )}
      {err && <p className="banner warn" role="alert">{err}</p>}
      <p className="muted small">Your plans are stored in India and are private to you.</p>
    </main>
  );
}
