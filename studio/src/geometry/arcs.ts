import type { Pt, Wall } from './types';

export interface Arc {
  cx: number;
  cy: number;
  r: number;
  /** Start angle (radians) of end 1, sweep (radians, > 0) and direction (+1 or -1). */
  a1: number;
  sweep: number;
  dir: 1 | -1;
  /** The middle point of the arc. */
  mid: Pt;
}

const nda = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The circle a curved wall follows, or null for a straight wall. */
export function arcOf(w: Pick<Wall, 'x1' | 'y1' | 'x2' | 'y2' | 'bulge'>): Arc | null {
  const s = w.bulge ?? 0;
  const c = Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
  if (Math.abs(s) < 0.02 || c < 0.01) return null;
  const nx = (w.y2 - w.y1) / c;
  const ny = -(w.x2 - w.x1) / c;
  const mx = (w.x1 + w.x2) / 2 + nx * s;
  const my = (w.y1 + w.y2) / 2 + ny * s;
  const r = (c * c) / 4 / (2 * Math.abs(s)) + Math.abs(s) / 2;
  const sg = Math.sign(s);
  const cx = mx - nx * sg * r;
  const cy = my - ny * sg * r;
  const sweep = 4 * Math.atan((2 * Math.abs(s)) / c);
  const a1 = Math.atan2(w.y1 - cy, w.x1 - cx);
  // Decide the way round from the middle of the arc: going by the far end alone
  // is ambiguous for an exact half circle.
  const am = Math.atan2(my - cy, mx - cx);
  const dir = Math.abs(nda(a1 + sweep / 2 - am)) <= Math.abs(nda(a1 - sweep / 2 - am)) ? 1 : -1;
  return { cx, cy, r, a1, sweep, dir, mid: { x: mx, y: my } };
}

/** Length along the centre line: the arc length for curved walls. */
export function centreLength(w: Wall): number {
  const a = arcOf(w);
  return a ? a.r * a.sweep : Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
}

/** The middle of a wall's centre line. */
export function wallMid(w: Wall): Pt {
  const a = arcOf(w);
  return a ? a.mid : { x: (w.x1 + w.x2) / 2, y: (w.y1 + w.y2) / 2 };
}

/** SVG path for the body of a wall: a band for straight walls, a ring segment for curved ones. */
export function wallOutline(w: Wall): string {
  const a = arcOf(w);
  if (!a) {
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1;
    const nx = (-(w.y2 - w.y1) / L) * (w.t / 2);
    const ny = ((w.x2 - w.x1) / L) * (w.t / 2);
    return `M${w.x1 + nx} ${w.y1 + ny}L${w.x2 + nx} ${w.y2 + ny}L${w.x2 - nx} ${w.y2 - ny}L${w.x1 - nx} ${w.y1 - ny}Z`;
  }
  const ro = a.r + w.t / 2;
  const ri = Math.max(0.001, a.r - w.t / 2);
  const a2 = a.a1 + a.dir * a.sweep;
  const at = (r: number, ang: number) => `${a.cx + r * Math.cos(ang)} ${a.cy + r * Math.sin(ang)}`;
  const large = a.sweep > Math.PI ? 1 : 0;
  const fwd = a.dir > 0 ? 1 : 0;
  return `M${at(ro, a.a1)}A${ro} ${ro} 0 ${large} ${fwd} ${at(ro, a2)}L${at(ri, a2)}A${ri} ${ri} 0 ${large} ${1 - fwd} ${at(ri, a.a1)}Z`;
}

/** Area of a wall's body in plan (for quantities). */
export function wallArea(w: Wall): number {
  return centreLength(w) * w.t;
}
