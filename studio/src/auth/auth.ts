import type { SupabaseClient } from '@supabase/supabase-js';

export type Role = 'member' | 'professional' | 'engineer' | 'admin' | 'super_admin';
export const ROLES: Role[] = ['member', 'professional', 'engineer', 'admin', 'super_admin'];
export const ROLE_NAME: Record<Role, string> = {
  member: 'Home owner / buyer', professional: 'Architect / designer', engineer: 'Structural engineer', admin: 'Admin (support)', super_admin: 'Super admin',
};

export interface User {
  id: string;
  name: string;
  contact: string;
  role: Role;
}

/** Sign-in target: an Indian mobile number gets an SMS code, an email gets an emailed code. */
export function readContact(input: string): { phone: string } | { email: string } | null {
  const s = input.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { email: s.toLowerCase() };
  const digits = s.replace(/[\s()-]/g, '');
  if (/^(\+91|0091|91)?[6-9]\d{9}$/.test(digits)) return { phone: `+91${digits.slice(-10)}` };
  if (/^\+[1-9]\d{7,14}$/.test(digits)) return { phone: digits };
  return null;
}

export async function sendCode(db: SupabaseClient, input: string): Promise<void> {
  const c = readContact(input);
  if (!c) throw new Error('Enter a 10-digit mobile number or an email address');
  const { error } = await db.auth.signInWithOtp({ ...c, options: { shouldCreateUser: true } });
  if (error) throw new Error(error.message);
}

export async function verifyCode(db: SupabaseClient, input: string, code: string): Promise<void> {
  const c = readContact(input);
  if (!c) throw new Error('Enter a 10-digit mobile number or an email address');
  const token = code.replace(/\s/g, '');
  const { error } = 'phone' in c ? await db.auth.verifyOtp({ phone: c.phone, token, type: 'sms' }) : await db.auth.verifyOtp({ email: c.email, token, type: 'email' });
  if (error) throw new Error(error.message);
}

export async function loadUser(db: SupabaseClient): Promise<User | null> {
  const { data } = await db.auth.getUser();
  const u = data.user;
  if (!u) return null;
  const { data: p } = await db.from('profiles').select('display_name,role').eq('id', u.id).maybeSingle();
  const prof = p as { display_name: string; role: Role } | null;
  return { id: u.id, name: prof?.display_name ?? '', contact: u.phone ? `+${u.phone.replace(/^\+/, '')}` : (u.email ?? ''), role: prof?.role ?? 'member' };
}

/** In local mode the person at the keyboard is the developer, so they get every role. */
export const LOCAL_USER: User = { id: 'local', name: 'Local developer', contact: 'This browser only', role: 'super_admin' };
