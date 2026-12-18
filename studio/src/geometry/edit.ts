import type { Pt, Wall } from './types';
import { exact } from './units';
import { arcOf } from './arcs';

const EPS = 1e-6;

/**
 * Where the centre line of wall `a` meets the centre line of wall `b`, as
 * [t along a, s along b] where 0..1 spans each wall. Null when parallel.
 */
export function crossing(a: Wall, b: Wall): [number, number] | null {
  const dx = a.x2 - a.x1;
  const dy = a.y2 - a.y1;
  const ex = b.x2 - b.x1;
  const ey = b.y2 - b.y1;
  const den = dx * ey - dy * ex;
  if (Math.abs(den) < 1e-12) return null;
  const qx = b.x1 - a.x1;
  const qy = b.y1 - a.y1;
  return [(qx * ey - qy * ex) / den, (qx * dy - qy * dx) / den];
}

const along = (w: Wall, p: Pt): number => {
  const dx = w.x2 - w.x1;
  const dy = w.y2 - w.y1;
  return ((p.x - w.x1) * dx + (p.y - w.y1) * dy) / (dx * dx + dy * dy || 1);
};

const piece = (w: Wall, t0: number, t1: number, id: string): Wall => ({
  ...w,
  id,
  x1: exact(w.x1 + (w.x2 - w.x1) * t0),
  y1: exact(w.y1 + (w.y2 - w.y1) * t0),
  x2: exact(w.x1 + (w.x2 - w.x1) * t1),
  y2: exact(w.y1 + (w.y2 - w.y1) * t1),
});

export type EditResult = { ok: true; walls: Wall[]; message: string } | { ok: false; message: string };

/**
 * Trim: remove the part of wall `id` around point `pick` between the nearest
 * walls crossing it on each side. A wall that crosses nothing is removed whole.
 * The pieces kept end on the centre line of the wall that cut them.
 */
export function trimWall(walls: Wall[], id: string, pick: Pt, newId: () => string): EditResult {
  const o = walls.find((w) => w.id === id);
  if (!o) return { ok: false, message: 'No such wall' };
  if (arcOf(o)) return { ok: false, message: 'Curved walls are not trimmed: use Erase, or set the curve to 0 first' };
  const L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) || 1;
  const tc = Math.max(0, Math.min(1, along(o, pick)));
  let lo: number | null = null;
  let hi: number | null = null;
  for (const b of walls) {
    if (b === o || arcOf(b)) continue;
    const x = crossing(o, b);
    if (!x) continue;
    const [t, s] = x;
    if (s < -EPS || s > 1 + EPS) continue;
    // A wall this one ends against (within half its thickness) also bounds the trim.
    const reach = b.t / 2 / L + EPS;
    if (t < tc && t > -reach && (lo === null || t > lo)) lo = t;
    if (t > tc && t < 1 + reach && (hi === null || t < hi)) hi = t;
  }
  if (lo === null && hi === null) return { ok: true, walls: walls.filter((w) => w !== o), message: 'Removed: it crosses no other wall' };
  const keep: Wall[] = [];
  if (lo !== null && lo > EPS) keep.push(piece(o, 0, lo, newId()));
  if (hi !== null && hi < 1 - EPS) keep.push(piece(o, hi, 1, newId()));
  const out = [...walls];
  out.splice(walls.indexOf(o), 1, ...keep);
  if (!keep.length) return { ok: true, walls: out, message: 'Removed the whole wall: it runs between the walls on either side' };
  return { ok: true, walls: out, message: `Trimmed ${exact((Math.min(hi ?? 1, 1) - Math.max(lo ?? 0, 0)) * L)} ft` };
}

/**
 * Extend: move the end of wall `id` nearer to `pick` onto the centre line of
 * the first wall in line with it.
 */
export function extendWall(walls: Wall[], id: string, pick: Pt): EditResult {
  const o = walls.find((w) => w.id === id);
  if (!o) return { ok: false, message: 'No such wall' };
  if (arcOf(o)) return { ok: false, message: 'Curved walls cannot be extended' };
  const end = along(o, pick) >= 0.5 ? 1 : 0;
  let best: number | null = null;
  for (const b of walls) {
    if (b === o || arcOf(b)) continue;
    const x = crossing(o, b);
    if (!x) continue;
    const [t, s] = x;
    if (s < -EPS || s > 1 + EPS) continue;
    if (end === 1 && t > 1 + EPS && (best === null || t < best)) best = t;
    if (end === 0 && t < -EPS && (best === null || t > best)) best = t;
  }
  if (best === null) return { ok: false, message: 'There is no wall in line with this end to extend to' };
  const nx = exact(o.x1 + (o.x2 - o.x1) * best);
  const ny = exact(o.y1 + (o.y2 - o.y1) * best);
  const L0 = Math.hypot(o.x2 - o.x1, o.y2 - o.y1);
  const moved: Wall = end === 1 ? { ...o, x2: nx, y2: ny } : { ...o, x1: nx, y1: ny };
  const L1 = Math.hypot(moved.x2 - moved.x1, moved.y2 - moved.y1);
  return { ok: true, walls: walls.map((w) => (w === o ? moved : w)), message: `Extended by ${exact(L1 - L0)} ft` };
}
