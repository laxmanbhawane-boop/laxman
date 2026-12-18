import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { ROLE_NAME, ROLES, type Role, type User } from '../auth/auth';

interface Row {
  id: string;
  display_name: string;
  phone: string | null;
  email: string | null;
  role: Role;
  created_at: string;
}

/** People and roles. Admins can look; only the super admin can change a role. */
export function Admin({ db, me }: { db: SupabaseClient; me: User }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  const load = async () => {
    const { data, error } = await db.from('profiles').select('id,display_name,phone,email,role,created_at').order('created_at', { ascending: false }).limit(500);
    if (error) setErr(error.message);
    else setRows(data as Row[]);
  };
  useEffect(() => {
    void load();
  }, []);

  const setRole = async (id: string, role: Role) => {
    const { error } = await db.rpc('set_user_role', { target: id, new_role: role });
    if (error) setErr(error.message);
    void load();
  };

  return (
    <main className="projects">
      <h1>People and roles</h1>
      {err && <p className="banner warn" role="alert">{err}</p>}
      {!rows ? (
        <p className="muted">Loading…</p>
      ) : (
        <table className="table">
          <thead><tr><th>Name</th><th>Contact</th><th>Joined</th><th>Role</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.display_name || '—'}</td>
                <td>{r.phone ? `+${r.phone.replace(/^\+/, '')}` : r.email}</td>
                <td>{new Date(r.created_at).toLocaleDateString()}</td>
                <td>
                  {me.role === 'super_admin' && r.id !== me.id ? (
                    <select aria-label={`Role for ${r.display_name || r.phone || r.email}`} value={r.role} onChange={(e) => setRole(r.id, e.target.value as Role)}>
                      {ROLES.map((x) => <option key={x} value={x}>{ROLE_NAME[x]}</option>)}
                    </select>
                  ) : (
                    ROLE_NAME[r.role]
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
